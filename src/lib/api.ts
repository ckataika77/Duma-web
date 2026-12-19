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
  ) {
    super(message);
  }
}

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
    throw new ApiError(`Can’t reach the Duma API at ${API_URL}. Check that it is running.`, 0);
  }
}

/** Sends one request. A FormData body goes up as a file upload, anything else as JSON. */
export async function api<T = unknown>(
  method: Method,
  path: string,
  body?: object,
  signal?: AbortSignal,
): Promise<Reply<T>> {
  const writes = method !== "GET";
  if (writes && !csrfToken()) await request(`${API_URL}/sanctum/csrf-cookie`, { signal });

  const send = () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (writes) headers["X-XSRF-TOKEN"] = csrfToken();
    const upload = body instanceof FormData;
    if (writes && !upload) headers["Content-Type"] = "application/json";
    return request(`${API_URL}/api/v1/${path}`, {
      method,
      headers,
      signal,
      body: !writes ? undefined : upload ? body : JSON.stringify(body ?? {}),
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
    throw new ApiError(
      response.status === 429
        ? "Too many tries. Wait a minute and try again."
        : json?.message || "The Duma API could not do that. Try again.",
      response.status,
      json?.code,
      json?.errors,
    );
  }
  return json ?? { data: undefined as T };
}

export function upload<T = unknown>(path: string, field: string, file: File, extra: Record<string, string> = {}) {
  const form = new FormData();
  form.set(field, file);
  for (const [name, value] of Object.entries(extra)) form.set(name, value);
  return api<T>("POST", path, form);
}
