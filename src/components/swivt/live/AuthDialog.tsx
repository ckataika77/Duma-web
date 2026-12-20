"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";
import { Dialog } from "../Dialog";
import { ApiForm, Field, useToast } from "./kit";
import { useSession, type AuthScreen } from "./Session";
import { CodeForm } from "./Account";
import { GoogleButton, hasGoogle } from "./Google";

const PASSWORD_HINT = "At least 8 characters, with a letter and a number";

/** Sign in, create an account, and get back in with a code. */
export function AuthDialog() {
  const { auth, openAuth } = useSession();
  return auth ? <AuthSteps key={auth} start={auth} close={() => openAuth(null)} /> : null;
}

function AuthSteps({ start, close }: { start: AuthScreen; close: () => void }) {
  const session = useSession();
  const toast = useToast();
  const [screen, setScreen] = useState<AuthScreen | "reset" | "verify">(start);
  const [identifier, setIdentifier] = useState("");
  const [channel, setChannel] = useState<"email" | "phone">("email");

  const titles = {
    login: "Sign in",
    register: "Create an account",
    forgot: "Reset your password",
    reset: "Choose a new password",
    verify: `Check your ${channel === "email" ? "email" : "phone"}`,
  };
  const signedIn = async (user: User) => {
    await session.refresh();
    toast(`Signed in as ${user.name}`);
  };

  const withGoogle = hasGoogle && (
    <>
      <GoogleButton
        done={async (idToken) => {
          try {
            const reply = await api<{ user: User }>("POST", "spa/auth/google", { id_token: idToken });
            await signedIn(reply.data.user);
            close();
          } catch (error) {
            toast(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
          }
        }}
      />
      <p className="my-3 text-center text-[13px] text-muted-foreground">or</p>
    </>
  );

  return (
    <Dialog title={titles[screen]} close={close}>
      {screen === "login" && (
        <>
          {withGoogle}
          <ApiForm
            submit="Sign in"
            send={async (values) => {
              const reply = await api<{ user: User }>("POST", "spa/auth/login", {
                identifier: values.text("identifier"),
                phone_country: "MW",
                password: values.raw("password"),
              });
              await signedIn(reply.data.user);
              close();
            }}
          >
            <Field label="Email or phone number" name="identifier" autoComplete="username" autoFocus defaultValue={identifier} />
            <Field label="Password" name="password" type="password" autoComplete="current-password" />
          </ApiForm>
          <Button variant="link" size="action" className="w-full" onClick={() => setScreen("forgot")}>
            Forgot your password?
          </Button>
          <Button variant="link" size="action" className="w-full" onClick={() => setScreen("register")}>
            New here? Create an account
          </Button>
        </>
      )}
      {screen === "register" && (
        <>
          {withGoogle}
          <ApiForm
            submit="Create account"
            send={async (values) => {
              const contact = values.text("contact");
              const kind = contact.includes("@") ? "email" : "phone";
              const reply = await api<{ user: User }>("POST", "spa/auth/register", {
                name: values.text("name"),
                [kind]: contact,
                ...(kind === "phone" && { phone_country: "MW" }),
                password: values.raw("password"),
                password_confirmation: values.raw("password_confirmation"),
              });
              setChannel(kind);
              // Signing up sends no code by itself. Without one they can verify later, from Account.
              const sent = await api("POST", `me/${kind}/verification`).then(
                () => true,
                () => false,
              );
              await signedIn(reply.data.user);
              if (sent) setScreen("verify");
              else close();
            }}
          >
            <Field label="Full name" name="name" autoComplete="name" autoFocus maxLength={255} />
            <Field label="Email or phone number" name="contact" autoComplete="username" />
            <Field label="Password" name="password" type="password" autoComplete="new-password" hint={PASSWORD_HINT} />
            <Field label="Password again" name="password_confirmation" type="password" autoComplete="new-password" />
          </ApiForm>
          <Button variant="link" size="action" className="w-full" onClick={() => setScreen("login")}>
            Already have an account? Sign in
          </Button>
        </>
      )}
      {screen === "verify" && (
        <>
          <CodeForm
            path={`me/${channel}/verify`}
            resend={`me/${channel}/verification`}
            done={async () => {
              await session.refresh();
              toast("You’re verified");
              close();
            }}
          />
          <Button variant="link" size="action" className="w-full" onClick={close}>
            Do this later
          </Button>
        </>
      )}
      {screen === "forgot" && (
        <>
          <ApiForm
            submit="Send me a code"
            send={async (values) => {
              const to = values.text("identifier");
              await api("POST", "auth/password/forgot", { identifier: to, phone_country: "MW" });
              setIdentifier(to);
              setScreen("reset");
            }}
          >
            <Field label="Email or phone number" name="identifier" autoComplete="username" autoFocus defaultValue={identifier} />
          </ApiForm>
          <Button variant="link" size="action" className="w-full" onClick={() => setScreen("login")}>
            Back to sign in
          </Button>
        </>
      )}
      {screen === "reset" && (
        <ApiForm
          submit="Save new password"
          send={async (values) => {
            await api("POST", "auth/password/reset", {
              identifier,
              phone_country: "MW",
              code: values.text("code"),
              password: values.raw("password"),
              password_confirmation: values.raw("password_confirmation"),
            });
            toast("Password changed. Sign in with the new one.");
            setScreen("login");
          }}
        >
          <p>If {identifier} has an account, a 6-digit code is on its way.</p>
          <Field label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus />
          <Field label="New password" name="password" type="password" autoComplete="new-password" hint={PASSWORD_HINT} />
          <Field label="New password again" name="password_confirmation" type="password" autoComplete="new-password" />
        </ApiForm>
      )}
    </Dialog>
  );
}
