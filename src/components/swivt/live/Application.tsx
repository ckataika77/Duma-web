"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { api, API_URL, upload } from "@/lib/api";
import type { Application, ApplicationDocument, Requirement } from "@/lib/types";
import { Dialog } from "../Dialog";
import {
  ActionButton,
  ApiForm,
  Area,
  AskButton,
  DOCUMENTS,
  Field,
  Loaded,
  moment,
  pickFile,
  Status,
  useApi,
  useChange,
  useToast,
} from "./kit";

const OPEN = ["draft", "submitted", "changes_requested"];

/** Asking DumaBuy to list a restaurant, and following that application. */
export function Applications() {
  const list = useApi<Application[]>("restaurant-applications");
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  return (
    <div className="ops-stack live-account">
      <Loaded from={list}>
        {(all) => (
          <>
            {!all.some((item) => OPEN.includes(item.status)) && (
              <div className="live-actions">
                <button className="primary-action" onClick={() => setAdding(true)}>
                  <Plus size={16} /> Apply to list a restaurant
                </button>
              </div>
            )}
            {!all.length && (
              <p className="live-empty">
                Tell us about your restaurant. DumaBuy reviews every new one before it can take orders.
              </p>
            )}
            {all.map((item) => (
              <ApplicationCard key={item.id} id={item.id} changed={list.reload} />
            ))}
          </>
        )}
      </Loaded>
      {adding && (
        <Dialog title="Apply to list a restaurant" close={() => setAdding(false)}>
          <ApplicationForm
            saved={() => {
              setAdding(false);
              toast("Application saved");
              list.reload();
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

function ApplicationForm({ application: a, saved }: { application?: Application; saved: () => void }) {
  const text = (value?: string | null) => value ?? "";
  return (
    <ApiForm
      submit="Save details"
      send={async (values) => {
        const names = [
          "registration_number",
          "tax_number",
          "contact_phone",
          "contact_email",
          "city",
          "address",
          "branch_name",
          "description",
        ];
        const body = {
          business_name: values.text("business_name"),
          ...Object.fromEntries(names.map((name) => [name, values.orNull(name)])),
        };
        if (a) await api("PATCH", `restaurant-applications/${a.id}`, body);
        else await api("POST", "restaurant-applications", body);
        saved();
      }}
    >
      <Field label="Restaurant name" name="business_name" defaultValue={text(a?.business_name)} maxLength={150} autoFocus />
      <div className="form-two">
        <Field label="Business phone" name="contact_phone" type="tel" optional defaultValue={text(a?.contact_phone)} placeholder="+265" />
        <Field label="Business email" name="contact_email" type="email" optional defaultValue={text(a?.contact_email)} />
      </div>
      <div className="form-two">
        <Field label="Registration number" name="registration_number" optional defaultValue={text(a?.registration_number)} maxLength={64} />
        <Field label="TPIN" name="tax_number" optional defaultValue={text(a?.tax_number)} maxLength={32} />
      </div>
      <div className="form-two">
        <Field label="City" name="city" defaultValue={text(a?.city)} maxLength={100} />
        <Field label="First branch name" name="branch_name" optional defaultValue={text(a?.branch.name)} maxLength={150} />
      </div>
      <Field label="Street address" name="address" defaultValue={text(a?.address)} maxLength={500} />
      <Area label="About the restaurant (optional)" name="description" defaultValue={text(a?.description)} maxLength={2000} />
    </ApiForm>
  );
}

/** What was filled in, as both the applicant and the reviewer see it. */
export function ApplicationFacts({ application: a }: { application: Application }) {
  const facts: [string, string | null | undefined][] = [
    ["Business type", a.business_structure?.name],
    ["Registration number", a.registration_number],
    ["TPIN", a.tax_number],
    ["Phone", a.contact_phone],
    ["Email", a.contact_email],
    ["Address", [a.address, a.city].filter(Boolean).join(", ")],
    ["First branch", a.branch.name],
    ["About", a.description],
  ];
  return (
    <dl className="live-facts">
      {facts.map(
        ([label, value]) =>
          value && (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

export const documentUrl = (path: string, document: ApplicationDocument) =>
  `${API_URL}/api/v1/${path}/documents/${document.id}/download`;

function ApplicationCard({ id, changed }: { id: number; changed: () => void }) {
  const path = `restaurant-applications/${id}`;
  const application = useApi<Application>(path);
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const sending = useChange();
  const refresh = () => {
    application.reload();
    changed();
  };
  const send = (requirement?: Requirement) =>
    pickFile(DOCUMENTS, async (file) => {
      const extra: Record<string, string> = requirement ? { requirement_id: `${requirement.id}` } : {};
      if (await sending.run(() => upload(`${path}/documents`, "file", file, extra), "Document sent"))
        application.reload();
    });
  return (
    <Loaded from={application}>
      {(a) => {
        const editable = a.status === "draft" || a.status === "changes_requested";
        const takesDocuments = a.status === "submitted" || a.status === "changes_requested";
        const documents = (a.documents ?? []).filter((document) => document.status === "live");
        const note = a.review_note ?? a.rejection_reason;
        return (
          <section className="ops-panel">
            <div className="ops-panel-heading">
              <div>
                <h3>{a.business_name}</h3>
                {a.submitted_at && <p>Sent {moment(a.submitted_at)}</p>}
              </div>
              <Status value={a.status} good={a.status === "approved"} />
            </div>
            {note && <p className="form-error live-pad">DumaBuy says: {note}</p>}
            <ApplicationFacts application={a} />
            {a.requirements?.map((requirement) => (
              <div className="live-row" key={requirement.id}>
                <div>
                  <h3>{requirement.title}</h3>
                  <p>
                    {[
                      requirement.is_required ? "Required" : "If you have it",
                      documents
                        .filter((document) => document.requirement_id === requirement.id)
                        .map((document) => document.original_name)
                        .join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {requirement.status !== "outstanding" ? (
                  <Status value={requirement.status} good />
                ) : (
                  takesDocuments && (
                    <button className="outline-action" disabled={sending.busy} onClick={() => send(requirement)}>
                      Upload
                    </button>
                  )
                )}
              </div>
            ))}
            {documents.map((document) => (
              <div className="live-row" key={document.id}>
                <div>
                  <h3>
                    <a href={documentUrl(path, document)} target="_blank" rel="noopener">
                      {document.original_name}
                    </a>
                  </h3>
                  <p>Sent {moment(document.uploaded_at)}</p>
                </div>
                {takesDocuments && (
                  <ActionButton run={() => api("DELETE", `${path}/documents/${document.id}`)} done="Document removed" then={application.reload}>
                    Remove
                  </ActionButton>
                )}
              </div>
            ))}
            {editable && !a.business_structure && (
              <p className="live-empty">
                Your details are saved, but this can’t be sent for review yet: it needs a business
                type, and DumaBuy hasn’t opened that list to restaurants.
              </p>
            )}
            {OPEN.includes(a.status) && (
              <div className="live-actions live-pad">
                {editable && a.business_structure && (
                  <ActionButton className="primary-action" run={() => api("POST", `${path}/submit`)} done="Sent for review" then={refresh}>
                    Send for review
                  </ActionButton>
                )}
                {editable && (
                  <button className="outline-action" onClick={() => setEditing(true)}>
                    Edit details
                  </button>
                )}
                {takesDocuments && (
                  <button className="outline-action" disabled={sending.busy} onClick={() => send()}>
                    Upload another document
                  </button>
                )}
                <AskButton
                  className="outline-action danger-action"
                  title="Withdraw this application?"
                  text="DumaBuy stops reviewing it. To try again you start a new one."
                  action="Withdraw"
                  run={() => api("POST", `${path}/withdraw`)}
                  done="Application withdrawn"
                  then={refresh}
                >
                  Withdraw
                </AskButton>
              </div>
            )}
            {editing && (
              <Dialog title="Edit details" close={() => setEditing(false)}>
                <ApplicationForm
                  application={a}
                  saved={() => {
                    setEditing(false);
                    toast("Details saved");
                    refresh();
                  }}
                />
              </Dialog>
            )}
          </section>
        );
      }}
    </Loaded>
  );
}
