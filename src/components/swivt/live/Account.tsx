"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { Dialog } from "../Dialog";
import { GoogleAccount, GoogleButton, hasGoogle } from "./Google";
import { ActionButton, ApiForm, Field, Loaded, moment, Status, useApi, useToast } from "./kit";
import { useSession } from "./Session";

/** Takes the 6-digit code the API sent, and can ask for another. */
export function CodeForm({
  path,
  resend,
  resendBody,
  done,
}: {
  path: string;
  resend: string;
  resendBody?: object;
  done: () => unknown;
}) {
  return (
    <>
      <ApiForm
        submit="Confirm"
        send={async (values) => {
          await api("POST", path, { code: values.text("code") });
          await done();
        }}
      >
        <p>Enter the 6-digit code we sent you.</p>
        <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus />
      </ApiForm>
      <ActionButton variant="link" className="w-full" run={() => api("POST", resend, resendBody)} done="New code sent">
        Send another code
      </ActionButton>
    </>
  );
}

/** The signed-in person's name, contacts, password and devices. */
export function AccountSettings() {
  const session = useSession();
  const toast = useToast();
  const [passwordTurn, setPasswordTurn] = useState(0);
  const user = session.user!;
  return (
    <div className="ops-stack live-account">
      <ApiForm
        className="form-panel"
        submit="Save name"
        send={async (values) => {
          await api("PATCH", "me", { name: values.text("name") });
          await session.refresh();
          toast("Name saved");
        }}
      >
        <h2>Your details</h2>
        <Field label="Full name" name="name" defaultValue={user.name} autoComplete="name" maxLength={255} />
      </ApiForm>
      <section className="ops-panel">
        <Contact channel="email" value={user.email} verified={Boolean(user.email_verified_at)} />
        <Contact channel="phone" value={user.phone} verified={Boolean(user.phone_verified_at)} />
      </section>
      {user.has_password ? (
        <ApiForm
          key={passwordTurn}
          className="form-panel"
          submit="Change password"
          send={async (values) => {
            await api("PUT", "me/password", {
              current_password: values.raw("current_password"),
              password: values.raw("password"),
              password_confirmation: values.raw("password_confirmation"),
            });
            setPasswordTurn(passwordTurn + 1);
            toast("Password changed");
          }}
        >
          <h2>Password</h2>
          <Field label="Current password" name="current_password" type="password" autoComplete="current-password" />
          <div className="form-two">
            <Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" />
            <Field label="New password again" name="password_confirmation" type="password" autoComplete="new-password" />
          </div>
        </ApiForm>
      ) : (
        <p className="demo-caption">You sign in with Google, so this account has no password.</p>
      )}
      <GoogleAccount hasPassword={user.has_password} />
      <Devices />
    </div>
  );
}

function Contact({
  channel,
  value,
  verified,
}: {
  channel: "email" | "phone";
  value: string | null;
  verified: boolean;
}) {
  const session = useSession();
  const toast = useToast();
  const [step, setStep] = useState<"" | "change" | "change-code" | "claim-code" | "verify">("");
  const [change, setChange] = useState<Record<string, string>>({});
  /** The number or email in `change` is on another account. */
  const [taken, setTaken] = useState(false);
  /** Stands in for the password of someone who only signs in with Google. */
  const [idToken, setIdToken] = useState("");
  const hasPassword = session.user!.has_password;
  const label = channel === "email" ? "Email" : "Phone number";
  const finish = async (message: string) => {
    await session.refresh();
    setStep("");
    toast(message);
  };
  return (
    <div className="live-row">
      <div>
        <h3>{label}</h3>
        <p>{value ?? "Not added"}</p>
      </div>
      <div className="live-actions">
        {value && <Status value={verified ? "Verified" : "Not verified"} good={verified} />}
        {value && !verified && (
          <ActionButton run={() => api("POST", `me/${channel}/verification`)} done="Code sent" then={() => setStep("verify")}>
            Verify
          </ActionButton>
        )}
        <Button variant="outline" size="action"
          onClick={() => {
            setTaken(false);
            setStep("change");
          }}
        >
          {value ? "Change" : "Add"}
        </Button>
      </div>
      {step === "change" && (
        <Dialog title={`${value ? "Change" : "Add"} ${label.toLowerCase()}`} close={() => setStep("")}>
          <ApiForm
            submit="Send me a code"
            send={async (values) => {
              const body = {
                [channel]: values.text(channel),
                ...(channel === "phone" && { phone_country: "MW" }),
                ...(hasPassword
                  ? { current_password: values.raw("current_password") }
                  : { google_id_token: idToken }),
              };
              setChange(body);
              setTaken(false);
              try {
                await api("POST", `me/${channel}/change`, body);
              } catch (error) {
                setTaken(error instanceof ApiError && error.contactTaken);
                throw error;
              }
              setStep("change-code");
            }}
          >
            <Field label={`New ${label.toLowerCase()}`} name={channel} type={channel === "email" ? "email" : "tel"} placeholder={channel === "phone" ? "+265" : undefined} autoFocus />
            {hasPassword ? (
              <Field label="Your password" name="current_password" type="password" autoComplete="current-password" />
            ) : idToken ? (
              <p>Google has confirmed it’s you.</p>
            ) : hasGoogle ? (
              <>
                <p>Confirm it’s you with Google first.</p>
                <GoogleButton done={setIdToken} />
              </>
            ) : (
              <p>Use “Forgot your password?” to set a password first, so you can confirm it’s you.</p>
            )}
          </ApiForm>
          {taken && (
            <>
              <p>
                If {change[channel]} is yours and the other account never verified it, you can move it here. The other
                account loses it.
              </p>
              <ActionButton run={() => api("POST", `me/${channel}/claim`, change)} done="Code sent" then={() => setStep("claim-code")}>
                It’s mine, send a code
              </ActionButton>
            </>
          )}
        </Dialog>
      )}
      {step === "claim-code" && (
        <Dialog title="Confirm it’s yours" close={() => setStep("")}>
          <CodeForm path={`me/${channel}/claim/verify`} resend={`me/${channel}/claim`} resendBody={change} done={() => finish(`${label} saved`)} />
        </Dialog>
      )}
      {step === "change-code" && (
        <Dialog title="Confirm it’s yours" close={() => setStep("")}>
          <CodeForm path={`me/${channel}/change/verify`} resend={`me/${channel}/change`} resendBody={change} done={() => finish(`${label} saved`)} />
        </Dialog>
      )}
      {step === "verify" && (
        <Dialog title={`Verify your ${label.toLowerCase()}`} close={() => setStep("")}>
          <CodeForm path={`me/${channel}/verify`} resend={`me/${channel}/verification`} done={() => finish(`${label} verified`)} />
        </Dialog>
      )}
    </div>
  );
}

type Device = { id: number; name: string; last_used_at: string | null };

/** The phones and computers signed in through the Duma apps. */
function Devices() {
  const devices = useApi<Device[]>("me/tokens");
  return (
    <section className="ops-panel">
      <div className="ops-panel-heading">
        <div>
          <h3>Devices</h3>
          <p>Phones and computers signed in through the DumaBuy apps. This browser is not listed.</p>
        </div>
        {(devices.data?.length ?? 0) > 1 && (
          <ActionButton run={() => api("POST", "me/tokens/revoke-others")} done="All devices signed out" then={devices.reload}>
            Sign out all devices
          </ActionButton>
        )}
      </div>
      <Loaded from={devices}>
        {(list) =>
          list.length ? (
            list.map((device) => (
              <div className="live-row" key={device.id}>
                <div>
                  <h3>{device.name}</h3>
                  <p>{device.last_used_at ? `Last used ${moment(device.last_used_at)}` : "Not used yet"}</p>
                </div>
                <ActionButton run={() => api("DELETE", `me/tokens/${device.id}`)} done="Device signed out" then={devices.reload}>
                  Sign out
                </ActionButton>
              </div>
            ))
          ) : (
            <p className="live-empty">No other devices are signed in.</p>
          )
        }
      </Loaded>
    </section>
  );
}
