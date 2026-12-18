import { auth } from "@/src/lib/firebase";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | null,
    message: string,
    /** Message the API wrote for people (`detail.message`), if any. */
    public readonly userMessage: string | null = null
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isSubscriptionRequired() {
    return this.status === 403 && this.code === "subscription_required";
  }
}

async function getToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}

/** Authenticated fetch; non-2xx responses become `ApiError`. */
async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { cache: "no-store", ...init, headers });

  if (!res.ok) {
    let code: string | null = null;
    let userMessage: string | null = null;
    try {
      const body = await res.json() as { code?: string; detail?: { code?: string; message?: string } | string };
      // FastAPI wraps error details in `detail`
      if (typeof body.detail === "object" && body.detail !== null) {
        code = body.detail.code ?? null;
        userMessage = body.detail.message ?? null;
      } else if (typeof body.detail === "string" && body.detail.trim().length > 0 && res.status !== 500) {
        // HTTPException(detail='...') from the API carries the message people should see.
        userMessage = body.detail;
      } else {
        code = body.code ?? null;
      }
    } catch {
      // non-JSON error body
    }
    throw new ApiError(res.status, code, `HTTP ${res.status}: ${path}`, userMessage);
  }
  return res;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await send(path, init);
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown = {}, init: RequestInit = {}) =>
    request<T>(path, { ...init, method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown = {}) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown = {}) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  /** GET answered with bytes (PDF): the raw response, to read the body and headers. */
  getForResponse: (path: string) => send(path),
  /** POST answered with bytes (audio): the raw response, to read the body and headers. */
  postForResponse: (path: string, body: unknown, init: RequestInit = {}) =>
    send(path, { ...init, method: "POST", body: JSON.stringify(body) }),
};
