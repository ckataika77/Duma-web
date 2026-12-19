"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import type { Branch, Invitation, Member } from "@/lib/types";
import { Dialog } from "../Dialog";
import {
  ActionButton,
  ApiForm,
  AskButton,
  Choice,
  Field,
  initials,
  Loaded,
  moment,
  Status,
  Tick,
  useApi,
  useToast,
  words,
} from "./kit";
import { useSession } from "./Session";

/** Which roles each role may invite and manage. */
const MANAGES: Record<string, string[]> = {
  owner: ["owner", "manager", "cashier", "kitchen", "dispatcher"],
  manager: ["cashier", "kitchen", "dispatcher"],
};

/** The people in a restaurant or an institution, and who has been invited. */
export function TeamPage({
  kind,
  id,
  role,
  memberId,
}: {
  kind: "restaurants" | "institutions";
  id: number;
  role: string;
  memberId?: number;
}) {
  const base = `${kind}/${id}`;
  const session = useSession();
  const toast = useToast();
  const roles = kind === "institutions" ? (role === "manager" ? ["member", "manager"] : []) : (MANAGES[role] ?? []);
  const leads = roles.length > 0;
  const members = useApi<Member[]>(leads ? `${base}/members?per_page=100` : null);
  const invitations = useApi<Invitation[]>(leads ? `${base}/invitations` : null);
  const branches = useApi<Branch[]>(leads && kind === "restaurants" ? `${base}/branches?per_page=100` : null);
  const [editing, setEditing] = useState<Member | "new" | null>(null);
  const current = editing === "new" ? null : editing;

  const leave = (
    <AskButton
      className="outline-action danger-action"
      title="Leave this team?"
      text="You lose access until someone invites you again. The last owner or manager can’t leave."
      action="Leave team"
      run={() => api("POST", `${base}/leave`)}
      done="You left the team"
      then={session.refresh}
    >
      Leave team
    </AskButton>
  );
  if (!leads)
    return (
      <div className="ops-stack">
        <p className="live-empty">
          You’re here as {role}. Only {kind === "restaurants" ? "owners and managers" : "managers"} see the team list.
        </p>
        <div>{leave}</div>
      </div>
    );

  const scope = (member: Member) =>
    kind === "institutions"
      ? ""
      : member.branch_ids?.length
        ? ` · ${member.branch_ids.map((branch) => branches.data?.find((item) => item.id === branch)?.name ?? "a branch").join(", ")}`
        : " · all branches";

  return (
    <div className="ops-stack">
      <div className="live-actions">
        <button className="primary-action" onClick={() => setEditing("new")}>
          <UserPlus size={16} /> Invite someone
        </button>
      </div>
      <Loaded from={members}>
        {(list) => (
          <section className="ops-panel">
            {list.map((member) => {
              const path = `${base}/members/${member.id}`;
              const manages = roles.includes(member.role) && member.id !== memberId;
              return (
                <div className="live-row" key={member.id}>
                  <div className="live-person">
                    <span className="person-avatar">{initials(member.user.name)}</span>
                    <div>
                      <h3>{member.user.name}</h3>
                      <p>
                        {words(member.role)}
                        {scope(member)}
                      </p>
                    </div>
                  </div>
                  <div className="live-actions">
                    <Status value={member.id === memberId ? "You" : member.status} good={member.status === "active"} />
                    {manages && (
                      <>
                        {member.status === "active" && (
                          <button className="outline-action" onClick={() => setEditing(member)}>
                            Change role
                          </button>
                        )}
                        {member.status === "suspended" ? (
                          <ActionButton run={() => api("POST", `${path}/reinstate`)} done={`${member.user.name} can work again`} then={members.reload}>
                            Reinstate
                          </ActionButton>
                        ) : (
                          <AskButton
                            title={`Suspend ${member.user.name}?`}
                            text="They keep their place in the team but can’t do anything until you reinstate them."
                            action="Suspend"
                            reason={{ label: "Reason", max: 100, optional: true }}
                            run={(reason) => api("POST", `${path}/suspend`, { reason: reason || null })}
                            done={`${member.user.name} suspended`}
                            then={members.reload}
                          >
                            Suspend
                          </AskButton>
                        )}
                        <AskButton
                          title={`Remove ${member.user.name}?`}
                          text="To bring them back you invite them again."
                          action="Remove"
                          reason={{ label: "Reason", max: 100, optional: true }}
                          run={(reason) => api("DELETE", path, { reason: reason || null })}
                          done={`${member.user.name} removed`}
                          then={members.reload}
                        >
                          Remove
                        </AskButton>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </Loaded>
      <Loaded from={invitations}>
        {(list) => {
          const open = list.filter((invitation) => invitation.status === "pending");
          return open.length ? (
            <section className="ops-panel">
              <div className="ops-panel-heading">
                <h3>Waiting for an answer</h3>
              </div>
              {open.map((invitation) => (
                <div className="live-row" key={invitation.id}>
                  <div>
                    <h3>{invitation.target}</h3>
                    <p>
                      {words(invitation.role)} · expires {moment(invitation.expires_at)}
                    </p>
                  </div>
                  <ActionButton run={() => api("DELETE", `${base}/invitations/${invitation.id}`)} done="Invitation cancelled" then={invitations.reload}>
                    Cancel
                  </ActionButton>
                </div>
              ))}
            </section>
          ) : null;
        }}
      </Loaded>
      <div>{leave}</div>
      {editing && (
        <Dialog title={current ? `${current.user.name}’s role` : "Invite someone"} close={() => setEditing(null)}>
          <ApiForm
            submit={current ? "Save role" : "Send invitation"}
            send={async (values) => {
              const body = {
                role: values.text("role"),
                // An owner always has every branch.
                ...(kind === "restaurants" && {
                  branch_ids: values.text("role") === "owner" ? [] : values.ids("branch"),
                }),
              };
              if (current) {
                await api("PATCH", `${base}/members/${current.id}`, body);
                toast("Role saved");
                members.reload();
              } else {
                const target = values.text("target");
                await api("POST", `${base}/invitations`, {
                  ...body,
                  target,
                  channel: target.includes("@") ? "email" : "phone",
                });
                toast(`Invitation sent to ${target}`);
                invitations.reload();
              }
              setEditing(null);
            }}
          >
            {!current && (
              <Field label="Email or phone number" name="target" autoFocus hint="They get a code to enter under Profile, then Join a team." />
            )}
            <Choice label="Role" name="role" defaultValue={current?.role ?? roles.at(-1)} options={roles.map((item) => [item, words(item)])} />
            {Boolean(branches.data?.length) && (
              <fieldset className="option-fieldset">
                <legend>
                  Branches <small>None ticked means all of them</small>
                </legend>
                {branches.data!.map((branch) => (
                  <Tick key={branch.id} label={branch.name} name="branch" value={branch.id} defaultChecked={current?.branch_ids?.includes(branch.id)} />
                ))}
              </fieldset>
            )}
          </ApiForm>
        </Dialog>
      )}
    </div>
  );
}

/** Takes the code from an invitation. */
export function JoinTeam() {
  const session = useSession();
  const toast = useToast();
  return (
    <ApiForm
      className="form-panel"
      submit="Join team"
      send={async (values) => {
        await api("POST", "me/invitations/accept", { token: values.text("token") });
        await session.refresh();
        toast("You’re on the team. Switch workspace to start.");
      }}
    >
      <p>When a restaurant or company invites you, they send a code to your email or phone.</p>
      <Field label="Invitation code" name="token" autoComplete="off" maxLength={255} />
    </ApiForm>
  );
}
