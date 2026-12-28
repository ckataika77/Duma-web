/**
 * The one place the web app talks to the Duma API. It uses the API on this
 * computer unless NEXT_PUBLIC_API_URL says otherwise.
 *
 * Sign-in is a cookie session, so the app has to be opened on the same host
 * name as the API (http://localhost:3000 for http://localhost:8000).
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(
  /\/+$/,
  "",
);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code = "",
    readonly fields: Record<string, string[]> = {},
    /** Why a branch isn't taking orders, such as `closed`. */
    readonly reason: string | null = null,
  ) {
    super(message);
  }

  /** Another account already has the number or email that was sent. */
  get contactTaken() {
    return (
      this.status === 422 &&
      Object.values(this.fields).some(([problem]) => problem?.includes("already been taken"))
    );
  }
}

/** Sent to the window when the API no longer accepts the session a request relied on. */
export const SESSION_ENDED = "duma:session-ended";

export type Reply<T> = { data: T; meta?: { total: number; current_page: number; last_page: number } };
export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const csrfToken = () => {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : "";
};

async function request(url: string, init: RequestInit) {
  try {
    return await fetch(url, { ...init, credentials: "include" });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    console.error(`Can’t reach the Duma API at ${API_URL}.`, error);
    throw new ApiError("Can’t reach DumaBuy. Check your connection and try again.", 0);
  }
}

/** Sends one request, with any body as JSON. */
export async function api<T = unknown>(
  method: Method,
  path: string,
  body?: object,
  signal?: AbortSignal,
  /** Names the attempt, so sending it again can't do it twice. */
  idempotencyKey?: string,
): Promise<Reply<T>> {
  const writes = method !== "GET";
  if (writes && !csrfToken()) await request(`${API_URL}/sanctum/csrf-cookie`, { signal });

  const send = () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (writes) headers["X-XSRF-TOKEN"] = csrfToken();
    if (writes) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    return request(`${API_URL}/api/v1/${path}`, {
      method,
      headers,
      signal,
      body: writes ? JSON.stringify(body ?? {}) : undefined,
    });
  };

  let response = await send();
  if (response.status === 419) {
    // The session behind the token has ended: get a new token and try once more.
    await request(`${API_URL}/sanctum/csrf-cookie`, { signal });
    response = await send();
  }
  if (response.status === 204) return { data: undefined as T };

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    // `me` only asks whether anyone is signed in, and signing in has its own errors.
    if (response.status === 401 && !(method === "GET" && path === "me") && !path.includes("auth/"))
      window.dispatchEvent(new Event(SESSION_ENDED));
    throw new ApiError(
      response.status === 429
        ? "Too many tries. Wait a minute and try again."
        : json?.message || "Something went wrong. Try again.",
      response.status,
      json?.code,
      // Errors about cart lines aren't text: the message speaks for them.
      Object.fromEntries(
        Object.entries<string[]>(json?.errors ?? {}).filter(
          ([, [problem]]) => typeof problem === "string",
        ),
      ),
      json?.reason,
    );
  }
  return json ?? { data: undefined as T };
}

/**
 * Keeps one key for the same thing sent again, such as after a lost answer, and
 * a new one for anything else. The API then does it once.
 */
export class Attempt {
  private body = "";
  private key = "";

  async send<T>(path: string, body: object): Promise<Reply<T>> {
    const text = JSON.stringify([path, body]);
    if (!this.key || text !== this.body) this.key = crypto.randomUUID();
    this.body = text;
    try {
      const reply = await api<T>("POST", path, body, undefined, this.key);
      this.key = "";
      return reply;
    } catch (error) {
      // Refused for good. Without an answer, it may still have been done.
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        this.key = "";
        throw error;
      }
      throw new ApiError(
        "We didn’t get an answer, so we don’t know if it went through. Try again: it won’t be done twice.",
        error instanceof ApiError ? error.status : 0,
      );
    }
  }
}

/** Reads every page of a list. */
export async function apiAll<T>(path: string, signal?: AbortSignal): Promise<Reply<T>> {
  const first = await api<unknown[]>("GET", path, undefined, signal);
  const rest = await Promise.all(
    Array.from({ length: (first.meta?.last_page ?? 1) - 1 }, (_, i) =>
      api<unknown[]>("GET", `${path}&page=${i + 2}`, undefined, signal),
    ),
  );
  return { ...first, data: [first, ...rest].flatMap((reply) => reply.data) as T };
}
