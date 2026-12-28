"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, Clock3, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, apiAll, ApiError, type Reply } from "@/lib/api";

/* Text */

/** Prices come in tambala: 100 is MWK 1. */
export const kwacha = (minor: number) =>
  `MWK ${(minor / 100).toLocaleString("en", { maximumFractionDigits: 2 })}`;
export const words = (text: string) => {
  const plain = text.replaceAll("_", " ");
  return plain.charAt(0).toUpperCase() + plain.slice(1);
};
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
export const kilometres = (metres: number) =>
  `${(metres / 1000).toLocaleString("en", { maximumFractionDigits: 1 })} km`;
/** A moment in Malawi time, e.g. "Sat 19 Dec, 09:00". */
export const moment = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Africa/Blantyre",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: "Africa/Blantyre",
    hour: "2-digit",
    minute: "2-digit",
  });

/* Reading */

/** How long [poll] waits for an answer before asking again, in milliseconds. */
const PATIENCE = 30_000;

/** Reads one API path, or every page of a list, and keeps the last answer on screen while it is read again. */
export function useApi<T>(path: string | null, every = false) {
  const [state, setState] = useState<{
    path: string | null;
    turn: number;
    reply?: Reply<T>;
    error?: ApiError;
  }>({ path: null, turn: 0 });
  const [turn, setTurn] = useState(0);
  /** When the read under way began, or null when there is none. */
  const began = useRef<number | null>(null);
  useEffect(() => {
    if (!path) return;
    const stop = new AbortController();
    began.current = Date.now();
    (every ? apiAll<T>(path, stop.signal) : api<T>("GET", path, undefined, stop.signal)).then(
      (reply) => {
        if (stop.signal.aborted) return;
        began.current = null;
        setState({ path, turn, reply });
      },
      (error) => {
        if (stop.signal.aborted) return;
        began.current = null;
        setState((before) => ({
          path,
          turn,
          // An answer that is already on screen stays there.
          reply: before.path === path ? before.reply : undefined,
          error: error instanceof ApiError ? error : new ApiError("Something went wrong.", 0),
        }));
      },
    );
    return () => {
      began.current = null;
      stop.abort();
    };
  }, [path, turn, every]);
  const reload = useCallback(() => setTurn((value) => value + 1), []);
  const poll = useCallback(() => {
    if (began.current === null || Date.now() - began.current > PATIENCE) reload();
  }, [reload]);
  const current = path !== null && state.path === path ? state : undefined;
  return {
    data: current?.reply?.data,
    meta: current?.reply?.meta,
    error: current?.error,
    loading: path !== null && !current,
    /** Reading again while the old answer is still shown. */
    refreshing: current !== undefined && current.turn !== turn,
    reload,
    /** Reads again for `useRepeat`: waits for the last answer, which a slow connection may still be bringing. */
    poll,
  };
}

/** Calls again every so often while the page is being looked at, and on coming back to it. */
export function useRepeat(call: () => void, milliseconds: number | null) {
  useEffect(() => {
    if (!milliseconds) return;
    const look = () => {
      if (!document.hidden) call();
    };
    const timer = window.setInterval(look, milliseconds);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [call, milliseconds]);
}

export type Read<T> = Pick<ReturnType<typeof useApi<T>>, "data" | "error" | "reload">;

/** Shows what a read gave: waiting, what went wrong with a way to retry, or the content. */
export function Loaded<T>({
  from,
  waiting,
  children,
}: {
  from: Read<T>;
  /** Shown instead of the spinner, such as an outline of the page. */
  waiting?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error) return <Failed error={from.error} retry={from.reload} />;
  if (waiting) return waiting;
  return (
    <div className="page-loading" role="status">
      <span />
      <p>Loading</p>
    </div>
  );
}

export function Failed({ error, retry }: { error: ApiError; retry: () => void }) {
  return (
    <div className="module-empty" role="alert">
      <p>{error.message}</p>
      <Button variant="outline" size="action" onClick={retry}>
        <RefreshCw size={14} /> Try again
      </Button>
    </div>
  );
}

/* Saying what happened */

const ToastContext = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState("");
  const timer = useRef<number>(undefined);
  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(""), 3000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {message && (
        <div className="toast" role="status">
          <Check size={17} /> {message}
        </div>
      )}
    </ToastContext.Provider>
  );
}

/** Stands in for a screen the API has nothing for yet, rather than showing made-up records. */
export function NotYet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <Clock3 size={28} strokeWidth={1.5} />
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export function Status({ value, good }: { value: string; good: boolean }) {
  return <span className={`status-label ${good ? "good" : "waiting"}`}>{words(value)}</span>;
}

/* Changing */

const failure = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError("Something went wrong. Try again.", 0);

/** Runs a change from a button, saying how it went. */
export function useChange() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (change: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await change();
      toast(done);
      return true;
    } catch (error) {
      toast(failure(error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

export function ActionButton({
  children,
  run,
  done,
  then,
  className,
  variant = "outline",
}: {
  children: ReactNode;
  run: () => Promise<unknown>;
  done: string;
  then?: () => void;
  className?: string;
  variant?: "outline" | "link";
}) {
  const change = useChange();
  return (
    <Button
      variant={variant}
      size="action"
      className={className}
      disabled={change.busy}
      onClick={async () => {
        if (await change.run(run, done)) then?.();
      }}
    >
      {children}
    </Button>
  );
}

const FieldErrors = createContext<Record<string, string[]>>({});

/** Reads a form's fields by name, trimmed. */
export class Values {
  constructor(private readonly form: FormData) {}
  text = (name: string) => String(this.form.get(name) ?? "").trim();
  /** Exactly as typed, for passwords. */
  raw = (name: string) => String(this.form.get(name) ?? "");
}

/** A form that sends to the API and shows its answer, with each error beside its field. */
export function ApiForm({
  children,
  submit,
  send,
  className = "",
}: {
  children: ReactNode;
  submit: string;
  send: (values: Values) => Promise<unknown>;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const fields = error?.fields ?? {};
  return (
    <form
      className={`product-form ${className}`}
      onSubmit={async (event) => {
        event.preventDefault();
        const values = new Values(new FormData(event.currentTarget));
        setBusy(true);
        setError(null);
        try {
          await send(values);
        } catch (problem) {
          setError(failure(problem));
        } finally {
          setBusy(false);
        }
      }}
    >
      <FieldErrors.Provider value={fields}>{children}</FieldErrors.Provider>
      {error && (
        <p className="form-error" role="alert">
          {Object.values(fields)[0]?.[0] ?? error.message}
        </p>
      )}
      <Button type="submit" size="pill" disabled={busy}>
        {busy ? "One moment" : submit}
      </Button>
    </form>
  );
}

/** A password, hidden until its eye is pressed. */
function PasswordInput(props: React.ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <span className="relative block w-full">
      <Input {...props} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} className="pr-12" />
      <button
        type="button"
        aria-label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-[14px] text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
      >
        <Icon className="size-5" aria-hidden />
      </button>
    </span>
  );
}

type FieldProps = { label: string; name: string; hint?: string };

export function Field({
  label,
  name,
  hint,
  optional,
  ...input
}: FieldProps & { optional?: boolean } & Omit<React.ComponentProps<"input">, "name">) {
  const problem = useContext(FieldErrors)[name]?.[0];
  return (
    <Label className="leading-normal">
      {label}
      {optional && " (optional)"}
      {input.type === "password" ? (
        <PasswordInput
          name={name}
          required={!optional}
          aria-invalid={Boolean(problem)}
          // Otherwise the eye's name would be read as part of the field's.
          aria-label={[label, problem || hint].filter(Boolean).join(". ")}
          {...input}
        />
      ) : (
        <Input name={name} required={!optional} aria-invalid={Boolean(problem)} {...input} />
      )}
      {(problem || hint) && <small className={problem ? "form-error" : ""}>{problem || hint}</small>}
    </Label>
  );
}
