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
import { Check, Clock3, RefreshCw } from "lucide-react";
import { api, ApiError, type Reply } from "@/lib/api";
import { Dialog } from "../Dialog";

/* Text */

/** Prices come in tambala: 100 is MWK 1. */
export const kwacha = (minor: number) =>
  `MWK ${(minor / 100).toLocaleString("en", { maximumFractionDigits: 2 })}`;
export const toMinor = (text: string) => Math.round(Number(text) * 100);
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

/** Reads one API path and keeps the last answer on screen while it is read again. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{
    path: string | null;
    turn: number;
    reply?: Reply<T>;
    error?: ApiError;
  }>({ path: null, turn: 0 });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!path) return;
    const stop = new AbortController();
    api<T>("GET", path, undefined, stop.signal).then(
      (reply) => setState({ path, turn, reply }),
      (error) => {
        if (stop.signal.aborted) return;
        setState({
          path,
          turn,
          error: error instanceof ApiError ? error : new ApiError("Something went wrong.", 0),
        });
      },
    );
    return () => stop.abort();
  }, [path, turn]);
  const reload = useCallback(() => setTurn((value) => value + 1), []);
  const current = path !== null && state.path === path ? state : undefined;
  return {
    data: current?.reply?.data,
    meta: current?.reply?.meta,
    error: current?.error,
    loading: path !== null && !current,
    /** Reading again while the old answer is still shown. */
    refreshing: current !== undefined && current.turn !== turn,
    reload,
  };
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
      <button onClick={retry}>
        <RefreshCw size={14} /> Try again
      </button>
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
  className = "outline-action",
}: {
  children: ReactNode;
  run: () => Promise<unknown>;
  done: string;
  then?: () => void;
  className?: string;
}) {
  const change = useChange();
  return (
    <button
      type="button"
      className={className}
      disabled={change.busy}
      onClick={async () => {
        if (await change.run(run, done)) then?.();
      }}
    >
      {children}
    </button>
  );
}

const FieldErrors = createContext<Record<string, string[]>>({});

/** Reads a form's fields by name, trimmed. `orNull` is for fields that may be left out. */
export class Values {
  constructor(private readonly form: FormData) {}
  text = (name: string) => String(this.form.get(name) ?? "").trim();
  /** Exactly as typed, for passwords. */
  raw = (name: string) => String(this.form.get(name) ?? "");
  orNull = (name: string) => this.text(name) || null;
  on = (name: string) => this.form.get(name) !== null;
  ids = (name: string) => this.form.getAll(name).map(Number);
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
      <button className="form-submit" disabled={busy}>
        {busy ? "One moment" : submit}
      </button>
    </form>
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
    <label>
      {label}
      {optional && " (optional)"}
      <input name={name} required={!optional} aria-invalid={Boolean(problem)} {...input} />
      {(problem || hint) && <small className={problem ? "form-error" : ""}>{problem || hint}</small>}
    </label>
  );
}

export function Area({ label, name, hint, ...input }: FieldProps & React.ComponentProps<"textarea">) {
  const problem = useContext(FieldErrors)[name]?.[0];
  return (
    <label>
      {label}
      <textarea name={name} aria-invalid={Boolean(problem)} {...input} />
      {(problem || hint) && <small className={problem ? "form-error" : ""}>{problem || hint}</small>}
    </label>
  );
}

export function Choice({
  label,
  name,
  options,
  ...input
}: FieldProps & { options: [string | number, string][] } & React.ComponentProps<"select">) {
  const problem = useContext(FieldErrors)[name]?.[0];
  return (
    <label>
      {label}
      <select name={name} aria-invalid={Boolean(problem)} {...input}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {problem && <small className="form-error">{problem}</small>}
    </label>
  );
}

export function Tick({ label, name, ...input }: FieldProps & React.ComponentProps<"input">) {
  return (
    <label className="live-tick">
      <input type="checkbox" name={name} {...input} />
      <span>{label}</span>
    </label>
  );
}

/** Asks before a change that is hard to undo, and for a reason when the API wants one. */
export function AskButton({
  children,
  title,
  text,
  action,
  reason,
  run,
  done,
  then,
  className = "outline-action",
}: {
  children: ReactNode;
  title: string;
  text: string;
  action: string;
  reason?: { label: string; max: number; optional?: boolean };
  run: (reason: string) => Promise<unknown>;
  done: string;
  then?: () => void;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const toast = useToast();
  return (
    <>
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {children}
      </button>
      {asking && (
        <Dialog title={title} close={() => setAsking(false)}>
          <ApiForm
            submit={action}
            send={async (values) => {
              await run(values.text("reason"));
              setAsking(false);
              toast(done);
              then?.();
            }}
          >
            <p>{text}</p>
            {reason && (
              <Area
                label={`${reason.label}${reason.optional ? " (optional)" : ""}`}
                name="reason"
                required={!reason.optional}
                maxLength={reason.max}
              />
            )}
          </ApiForm>
        </Dialog>
      )}
    </>
  );
}

/** Opens the file picker. Nothing happens if it is closed without choosing. */
export function pickFile(accept: string, chosen: (file: File) => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) chosen(file);
  };
  input.click();
}
export const IMAGES = "image/jpeg,image/png,image/webp";
export const DOCUMENTS = "application/pdf,image/jpeg,image/png";
