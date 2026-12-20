"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { SocialAccount } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "../Dialog";
import { ApiForm, Field, Loaded, moment, useApi, useToast } from "./kit";

/**
 * Sign-in with Google. The client ID comes from NEXT_PUBLIC_GOOGLE_CLIENT_ID in
 * .env.local and must be one the API accepts too. Without it nothing about
 * Google is offered.
 */
const CLIENT = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export const hasGoogle = Boolean(CLIENT);

type Identity = {
  initialize: (options: {
    client_id: string;
    callback: (reply: { credential: string }) => void;
  }) => void;
  renderButton: (box: HTMLElement, options: Record<string, string | number>) => void;
};
type GoogleWindow = Window & {
  google?: { accounts?: { id: Identity } };
  dumaGoogle?: Promise<Identity>;
};

function loadIdentity() {
  const page = window as unknown as GoogleWindow;
  page.dumaGoogle ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve(page.google!.accounts!.id);
    script.onerror = () => {
      // Lets the next try load it again, such as once the connection is back.
      page.dumaGoogle = undefined;
      script.remove();
      reject(new Error("Google could not be loaded."));
    };
    document.head.append(script);
  });
  return page.dumaGoogle;
}

/** Google's own button, which its rules ask for. Gives the token that proves who signed in. */
export function GoogleButton({ done }: { done: (idToken: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(done);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    latest.current = done;
  }, [done]);
  useEffect(() => {
    if (!CLIENT) return;
    let current = true;
    loadIdentity().then(
      (identity) => {
        if (!current || !box.current) return;
        identity.initialize({
          client_id: CLIENT,
          callback: ({ credential }) => latest.current(credential),
        });
        identity.renderButton(box.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          width: Math.min(400, box.current.offsetWidth),
        });
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, []);
  if (!CLIENT) return null;
  return failed ? (
    <p className="text-center text-sm text-muted-foreground" role="status">
      Google can’t be reached right now.
    </p>
  ) : (
    <div ref={box} className="flex min-h-11 w-full justify-center" />
  );
}

/** Whether the account can be entered with Google, with a way to add or remove it. */
export function GoogleAccount({ hasPassword }: { hasPassword: boolean }) {
  const accounts = useApi<SocialAccount[]>("me/social-accounts");
  const toast = useToast();
  const [step, setStep] = useState<"" | "link" | "unlink">("");
  const [idToken, setIdToken] = useState("");
  const google = accounts.data?.find((one) => one.provider === "google");
  if (!google && !hasGoogle) return null;
  const finish = (message: string) => {
    setStep("");
    setIdToken("");
    accounts.reload();
    toast(message);
  };
  return (
    <section className="ops-panel">
      <Loaded from={accounts}>
        {() => (
          <div className="live-row">
            <div>
              <h3>Google</h3>
              <p>
                {google
                  ? `${google.email} · Added ${moment(google.linked_at).split(", ").slice(0, -1).join(", ")}`
                  : "Not connected"}
              </p>
            </div>
            {/* The only way into an account without a password can't be removed. */}
            {hasPassword && (
              <div className="live-actions">
                <Button
                  variant="outline"
                  size="action"
                  onClick={() => setStep(google ? "unlink" : "link")}
                >
                  {google ? "Disconnect" : "Connect"}
                </Button>
              </div>
            )}
          </div>
        )}
      </Loaded>
      {step === "link" && (
        <Dialog title="Connect Google" close={() => setStep("")}>
          {idToken ? (
            <ApiForm
              submit="Connect"
              send={async (values) => {
                await api("POST", "me/social-accounts/google", {
                  id_token: idToken,
                  current_password: values.raw("current_password"),
                });
                finish("Google connected");
              }}
            >
              <Field label="Your password" name="current_password" type="password" autoComplete="current-password" autoFocus />
            </ApiForm>
          ) : (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                Choose the Google account to sign in with, then confirm with your password.
              </p>
              <GoogleButton done={setIdToken} />
            </>
          )}
        </Dialog>
      )}
      {step === "unlink" && (
        <Dialog title="Disconnect Google" close={() => setStep("")}>
          <ApiForm
            submit="Disconnect"
            send={async (values) => {
              await api("DELETE", "me/social-accounts/google", {
                current_password: values.raw("current_password"),
              });
              finish("Google disconnected");
            }}
          >
            <p>You’ll sign in with your password from now on.</p>
            <Field label="Your password" name="current_password" type="password" autoComplete="current-password" autoFocus />
          </ApiForm>
        </Dialog>
      )}
    </section>
  );
}
