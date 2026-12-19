"use client";

import { useState } from "react";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { api } from "@/lib/api";
import type {
  AdminRestaurant,
  Application,
  DeliveryPolicy,
  ReferenceRow,
  Requirement,
} from "@/lib/types";
import { Dialog } from "../Dialog";
import { ApplicationFacts, documentUrl } from "./Application";
import {
  ActionButton,
  ApiForm,
  Area,
  AskButton,
  Choice,
  Field,
  kilometres,
  kwacha,
  Loaded,
  moment,
  Status,
  Tick,
  toMinor,
  useApi,
  useToast,
  words,
} from "./kit";
import { Pages } from "./Menu";

const REASON = { label: "Reason", max: 1000 };

/* Restaurants */

export function AdminRestaurants() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const list = useApi<AdminRestaurant[]>(
    `admin/restaurants?per_page=25&page=${page}${query && `&q=${encodeURIComponent(query)}`}${status && `&status=${status}`}`,
  );
  if (open !== null)
    return (
      <AdminRestaurantDetail
        id={open}
        back={() => {
          setOpen(null);
          list.reload();
        }}
      />
    );
  return (
    <div className="ops-stack">
      <SearchBar
        label="Search by name or number"
        search={(text) => {
          setQuery(text);
          setPage(1);
        }}
        statuses={["active", "suspended", "closed"]}
        status={status}
        setStatus={(value) => {
          setStatus(value);
          setPage(1);
        }}
      />
      <Loaded from={list}>
        {(restaurants) => (
          <section className="ops-panel">
            {!restaurants.length && <p className="live-empty">No restaurants match.</p>}
            {restaurants.map((item) => (
              <button className="live-row" key={item.id} onClick={() => setOpen(item.id)}>
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {[
                      `${item.branch_count ?? 0} branches`,
                      item.cuisines?.map((cuisine) => cuisine.name).join(", "),
                      item.branches_without_coordinates_count &&
                        `${item.branches_without_coordinates_count} without a map position`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="live-actions">
                  <Status value={item.status} good={item.status === "active"} />
                  <ChevronRight size={16} />
                </div>
              </button>
            ))}
          </section>
        )}
      </Loaded>
      <Pages meta={list.meta} go={setPage} />
    </div>
  );
}

function SearchBar({
  label,
  search,
  statuses,
  status,
  setStatus,
}: {
  label: string;
  search: (text: string) => void;
  statuses: string[];
  status: string;
  setStatus: (value: string) => void;
}) {
  return (
    <form
      className="ops-toolbar live-search"
      onSubmit={(event) => {
        event.preventDefault();
        search(String(new FormData(event.currentTarget).get("q")).trim());
      }}
    >
      <input name="q" type="search" aria-label={label} placeholder={label} />
      <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Any status</option>
        {statuses.map((item) => (
          <option key={item} value={item}>
            {words(item)}
          </option>
        ))}
      </select>
      <button className="outline-action">Search</button>
    </form>
  );
}

function AdminRestaurantDetail({ id, back }: { id: number; back: () => void }) {
  const path = `admin/restaurants/${id}`;
  const restaurant = useApi<AdminRestaurant>(path);
  const change = (status: string, label: string, text: string) => (
    <AskButton
      title={`${label} this restaurant?`}
      text={text}
      action={label}
      reason={{ label: "Reason", max: 100, optional: true }}
      run={(reason) => api("PATCH", `${path}/status`, { status, reason: reason || null })}
      done={`Restaurant is now ${status}`}
      then={restaurant.reload}
    >
      {label}
    </AskButton>
  );
  return (
    <div className="ops-stack">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> All restaurants
      </button>
      <Loaded from={restaurant}>
        {(data) => (
          <>
            <div className="ops-toolbar">
              <div>
                <h2>{data.name}</h2>
                <p>{data.description}</p>
              </div>
              <div className="live-actions">
                <Status value={data.status} good={data.status === "active"} />
                {data.status === "active"
                  ? change("suspended", "Suspend", "Customers stop seeing it and it can’t take orders.")
                  : change("active", "Activate", "Customers can see it again.")}
                {data.status !== "closed" &&
                  change("closed", "Close", "Customers stop seeing it. Use this when a restaurant has left DumaBuy.")}
              </div>
            </div>
            <section className="ops-panel">
              <div className="ops-panel-heading">
                <h3>Owners</h3>
              </div>
              {data.owners?.map((owner) => (
                <div className="live-row" key={owner.membership_id}>
                  <div>
                    <h3>{owner.name}</h3>
                    <p>{owner.email}</p>
                  </div>
                </div>
              ))}
            </section>
            <section className="ops-panel">
              <div className="ops-panel-heading">
                <div>
                  <h3>Branches</h3>
                  <p>A hold stops a branch taking orders until you lift it.</p>
                </div>
              </div>
              {data.branches?.map((branch) => (
                <div className="live-row" key={branch.id}>
                  <div>
                    <h3>{branch.name}</h3>
                    <p>{[branch.address, branch.city].filter(Boolean).join(", ")}</p>
                  </div>
                  <div className="live-actions">
                    <Status value={branch.is_active ? "Active" : "Not active"} good={branch.is_active} />
                    <AskButton
                      title={`Put ${branch.name} on hold?`}
                      text="It stops taking orders at once. The restaurant sees your reason."
                      action="Put on hold"
                      reason={{ label: "Reason", max: 100 }}
                      run={(reason) => api("POST", `${path}/branches/${branch.id}/hold`, { reason })}
                      done={`${branch.name} is on hold`}
                    >
                      Hold
                    </AskButton>
                    <ActionButton run={() => api("DELETE", `${path}/branches/${branch.id}/hold`)} done={`${branch.name} is not on hold`}>
                      Lift hold
                    </ActionButton>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </Loaded>
    </div>
  );
}

/* Applications */

const REVIEW_STATUSES = ["submitted", "changes_requested", "approved", "rejected", "withdrawn"];

export function AdminApplications() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("submitted");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const list = useApi<Application[]>(
    `admin/restaurant-applications?per_page=25&page=${page}${query && `&q=${encodeURIComponent(query)}`}${status && `&status=${status}`}`,
  );
  if (open !== null)
    return (
      <Review
        id={open}
        back={() => {
          setOpen(null);
          list.reload();
        }}
      />
    );
  return (
    <div className="ops-stack">
      <SearchBar
        label="Search by business or applicant’s email"
        search={(text) => {
          setQuery(text);
          setPage(1);
        }}
        statuses={REVIEW_STATUSES}
        status={status}
        setStatus={(value) => {
          setStatus(value);
          setPage(1);
        }}
      />
      <Loaded from={list}>
        {(applications) => (
          <section className="ops-panel">
            {!applications.length && <p className="live-empty">No applications here.</p>}
            {applications.map((item) => (
              <button className="live-row" key={item.id} onClick={() => setOpen(item.id)}>
                <div>
                  <h3>{item.business_name}</h3>
                  <p>
                    {[item.applicant?.name, item.city, item.submitted_at && `sent ${moment(item.submitted_at)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="live-actions">
                  <Status value={item.status} good={item.status === "approved"} />
                  <ChevronRight size={16} />
                </div>
              </button>
            ))}
          </section>
        )}
      </Loaded>
      <Pages meta={list.meta} go={setPage} />
    </div>
  );
}

function Review({ id, back }: { id: number; back: () => void }) {
  const path = `admin/restaurant-applications/${id}`;
  const application = useApi<Application>(path);
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [checking, setChecking] = useState<Requirement | null>(null);
  return (
    <div className="ops-stack live-account">
      <button className="back-link" onClick={back}>
        <ArrowLeft size={16} /> All applications
      </button>
      <Loaded from={application}>
        {(a) => {
          const pending = a.status === "submitted";
          const documents = (a.documents ?? []).filter((document) => document.status === "live");
          return (
            <>
              <div className="ops-toolbar">
                <div>
                  <h2>{a.business_name}</h2>
                  <p>
                    {[a.applicant?.name, a.applicant?.email ?? a.applicant?.phone].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Status value={a.status} good={a.status === "approved"} />
              </div>
              {(a.review_note || a.rejection_reason) && (
                <p className="form-error">You told them: {a.rejection_reason ?? a.review_note}</p>
              )}
              <section className="ops-panel">
                <ApplicationFacts application={a} />
              </section>
              <section className="ops-panel">
                <div className="ops-panel-heading">
                  <h3>Documents needed</h3>
                  {pending && (
                    <button className="outline-action" onClick={() => setAsking(true)}>
                      <Plus size={14} /> Ask for another
                    </button>
                  )}
                </div>
                {!a.requirements?.length && <p className="live-empty">Nothing was asked for.</p>}
                {a.requirements?.map((requirement) => {
                  const one = `${path}/requirements/${requirement.id}`;
                  return (
                    <div className="live-row" key={requirement.id}>
                      <div>
                        <h3>{requirement.title}</h3>
                        <p>{[requirement.is_required ? "Required" : "Optional", requirement.note, requirement.waiver_reason].filter(Boolean).join(" · ")}</p>
                      </div>
                      <div className="live-actions">
                        <Status value={requirement.status} good={requirement.status !== "outstanding"} />
                        {pending && requirement.status === "outstanding" && (
                          <>
                            {documents.length > 0 && (
                              <button className="outline-action" onClick={() => setChecking(requirement)}>
                                Accept a document
                              </button>
                            )}
                            <AskButton
                              title={`Do without “${requirement.title}”?`}
                              text="The application can be approved without it. Your reason is kept on record."
                              action="Waive"
                              reason={REASON}
                              run={(reason) => api("POST", `${one}/waive`, { reason })}
                              done="Requirement waived"
                              then={application.reload}
                            >
                              Waive
                            </AskButton>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
              <section className="ops-panel">
                <div className="ops-panel-heading">
                  <h3>Sent by the applicant</h3>
                </div>
                {!documents.length && <p className="live-empty">No documents yet.</p>}
                {documents.map((document) => (
                  <div className="live-row" key={document.id}>
                    <div>
                      <h3>
                        <a href={documentUrl(path, document)} target="_blank" rel="noopener">
                          {document.original_name}
                        </a>
                      </h3>
                      <p>{moment(document.uploaded_at)}</p>
                    </div>
                    {pending && (
                      <AskButton
                        title={`Reject ${document.original_name}?`}
                        text="The applicant sees your reason and can send another."
                        action="Reject document"
                        reason={REASON}
                        run={(reason) => api("POST", `${path}/documents/${document.id}/reject`, { reason })}
                        done="Document rejected"
                        then={application.reload}
                      >
                        Reject
                      </AskButton>
                    )}
                  </div>
                ))}
              </section>
              {pending && (
                <div className="live-actions">
                  <AskButton
                    className="primary-action"
                    title={`Approve ${a.business_name}?`}
                    text="This creates the restaurant with its first branch and makes the applicant its owner."
                    action="Approve"
                    run={() => api("POST", `${path}/approve`)}
                    done={`${a.business_name} approved`}
                    then={application.reload}
                  >
                    Approve
                  </AskButton>
                  <AskButton
                    title="Ask for changes"
                    text="The applicant can edit and send it again."
                    action="Send back"
                    reason={{ label: "What needs changing", max: 1000 }}
                    run={(review_note) => api("POST", `${path}/request-changes`, { review_note })}
                    done="Sent back to the applicant"
                    then={application.reload}
                  >
                    Ask for changes
                  </AskButton>
                  <AskButton
                    className="outline-action danger-action"
                    title={`Reject ${a.business_name}?`}
                    text="This ends the application. The applicant sees your reason."
                    action="Reject"
                    reason={REASON}
                    run={(reason) => api("POST", `${path}/reject`, { reason })}
                    done="Application rejected"
                    then={application.reload}
                  >
                    Reject
                  </AskButton>
                </div>
              )}
              {asking && (
                <Dialog title="Ask for a document" close={() => setAsking(false)}>
                  <ApiForm
                    submit="Ask for it"
                    send={async (values) => {
                      await api("POST", `${path}/requirements`, {
                        title: values.text("title"),
                        note: values.orNull("note"),
                        is_required: values.on("is_required"),
                      });
                      setAsking(false);
                      toast("Added to what they need to send");
                      application.reload();
                    }}
                  >
                    <Field label="Document" name="title" maxLength={150} autoFocus />
                    <Area label="Note for the applicant (optional)" name="note" maxLength={1000} />
                    <Tick label="They can’t be approved without it" name="is_required" defaultChecked />
                  </ApiForm>
                </Dialog>
              )}
              {checking && (
                <Dialog title={checking.title} close={() => setChecking(null)}>
                  <ApiForm
                    submit="Accept"
                    send={async (values) => {
                      await api("POST", `${path}/requirements/${checking.id}/satisfy`, {
                        document_id: Number(values.text("document_id")),
                      });
                      setChecking(null);
                      toast("Document accepted");
                      application.reload();
                    }}
                  >
                    <Choice
                      label="Which document covers this?"
                      name="document_id"
                      defaultValue={documents.find((one) => one.requirement_id === checking.id)?.id}
                      options={documents.map((document) => [document.id, document.original_name])}
                    />
                  </ApiForm>
                </Dialog>
              )}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

/* Delivery limits */

export function AdminDelivery() {
  const policies = useApi<DeliveryPolicy[]>("admin/delivery-policies");
  const toast = useToast();
  return (
    <Loaded from={policies}>
      {(list) => {
        const now = list.find((policy) => policy.is_current);
        return (
          <div className="ops-stack live-account">
            <ApiForm
              key={now?.id ?? 0}
              className="form-panel"
              submit="Save limits"
              send={async (values) => {
                await api("POST", "admin/delivery-policies", {
                  currency: "MWK",
                  expected_policy_id: now?.id ?? null,
                  min_fee_minor: toMinor(values.text("min")),
                  max_fee_minor: toMinor(values.text("max")),
                  max_distance_m: Math.round(Number(values.text("distance")) * 1000),
                  max_zones_per_branch: Number(values.text("zones")),
                  note: values.orNull("note"),
                });
                toast("Delivery limits saved");
                policies.reload();
              }}
            >
              <h2>Delivery limits</h2>
              <p>Restaurants set their own delivery zones inside these limits. Zones that fall outside stop working.</p>
              <div className="form-two">
                <Field label="Lowest fee (MWK)" name="min" type="number" min={0} step="any" defaultValue={now ? now.min_fee_minor / 100 : ""} />
                <Field label="Highest fee (MWK)" name="max" type="number" min={0} step="any" defaultValue={now ? now.max_fee_minor / 100 : ""} />
              </div>
              <div className="form-two">
                <Field label="Furthest distance (km)" name="distance" type="number" min={0.1} max={100} step="any" defaultValue={now ? now.max_distance_m / 1000 : ""} />
                <Field label="Most zones per branch" name="zones" type="number" min={1} max={20} defaultValue={now?.max_zones_per_branch} />
              </div>
              <Field label="Why you’re changing them" name="note" optional maxLength={1000} />
            </ApiForm>
            <section className="ops-panel">
              <div className="ops-panel-heading">
                <h3>History</h3>
              </div>
              {!list.length && <p className="live-empty">No limits set yet.</p>}
              {list.map((policy) => (
                <div className="live-row" key={policy.id}>
                  <div>
                    <h3>
                      {kwacha(policy.min_fee_minor)} to {kwacha(policy.max_fee_minor)}, up to {kilometres(policy.max_distance_m)}
                    </h3>
                    <p>{[moment(policy.created_at), policy.note].filter(Boolean).join(" · ")}</p>
                  </div>
                  {policy.is_current && <Status value="In use" good />}
                </div>
              ))}
            </section>
          </div>
        );
      }}
    </Loaded>
  );
}

/* Lists the apps choose from */

const LISTS = { cuisines: "Cuisines", "business-structures": "Business types", "document-types": "Documents" };
type List = keyof typeof LISTS;

export function AdminLists() {
  const [list, setList] = useState<List>("cuisines");
  const rows = useApi<ReferenceRow[]>(`admin/${list}`);
  const [editing, setEditing] = useState<ReferenceRow | "new" | null>(null);
  const toast = useToast();
  const current = editing === "new" ? null : editing;
  const cuisine = list === "cuisines";
  return (
    <div className="ops-stack">
      <div className="detail-tabs">
        {(Object.keys(LISTS) as List[]).map((item) => (
          <button className={list === item ? "active" : ""} onClick={() => setList(item)} key={item}>
            {LISTS[item]}
          </button>
        ))}
      </div>
      <div className="live-actions">
        <button className="primary-action" onClick={() => setEditing("new")}>
          <Plus size={16} /> Add
        </button>
      </div>
      <Loaded from={rows}>
        {(all) => (
          <section className="ops-panel">
            {all.map((row) => (
              <div className="live-row" key={row.id}>
                <div>
                  <h3>{row.name}</h3>
                  <p>{[row.requirement && words(row.requirement), row.description].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="live-actions">
                  <Status value={row.is_active ? "In use" : "Off"} good={row.is_active} />
                  <button className="outline-action" onClick={() => setEditing(row)}>
                    Edit
                  </button>
                  <AskButton
                    title={`Delete ${row.name}?`}
                    text="Only something nobody uses can be deleted. Turn it off instead to hide it."
                    action="Delete"
                    run={() => api("DELETE", `admin/${list}/${row.id}`)}
                    done={`${row.name} deleted`}
                    then={rows.reload}
                  >
                    Delete
                  </AskButton>
                </div>
              </div>
            ))}
          </section>
        )}
      </Loaded>
      {editing && (
        <Dialog title={current ? `Edit ${current.name}` : `Add to ${LISTS[list].toLowerCase()}`} close={() => setEditing(null)}>
          <ApiForm
            submit="Save"
            send={async (values) => {
              const name = values.text("name");
              const key = name.toLowerCase().replace(/[^a-z0-9]+/g, cuisine ? "-" : "_").replace(/^[-_]+|[-_]+$/g, "");
              const body = {
                name,
                is_active: values.on("is_active"),
                ...(!cuisine && { description: values.orNull("description") }),
                ...(list === "document-types" && { requirement: values.text("requirement") }),
              };
              if (current) await api("PATCH", `admin/${list}/${current.id}`, body);
              else await api("POST", `admin/${list}`, { ...body, [cuisine ? "slug" : "code"]: key });
              setEditing(null);
              toast(`${name} saved`);
              rows.reload();
            }}
          >
            <Field label="Name" name="name" defaultValue={current?.name} maxLength={cuisine ? 80 : 120} autoFocus />
            {!cuisine && <Area label="Description (optional)" name="description" defaultValue={current?.description ?? ""} maxLength={1000} />}
            {list === "document-types" && (
              <Choice
                label="Who sends it"
                name="requirement"
                defaultValue={current?.requirement ?? "optional"}
                options={[
                  ["required", "Every restaurant"],
                  ["conditional", "Depends on the business type"],
                  ["optional", "Only if they have it"],
                ]}
              />
            )}
            <Tick label="In use" name="is_active" defaultChecked={current?.is_active ?? true} />
          </ApiForm>
        </Dialog>
      )}
    </div>
  );
}
