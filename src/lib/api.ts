// API client: every call to the backend goes through here.
// It reads the sign-in cookie on the Next.js server, so never import it from a
// "use client" file. The browser must not call the API directly.
import { readAuthToken } from "@/lib/auth-token";

type QueryValue = string | number | boolean | null | undefined;

export type ApiOptions = Omit<RequestInit, "method" | "body"> & {
  /** Added to the URL as ?key=value. Empty values are skipped. */
  params?: Record<string, QueryValue>;
};

/** Thrown when a call fails. Use `errorCode` to pick the message to show. */
export class ApiError extends Error {
  errorCode: string;
  status: number;

  constructor(errorCode: string, status: number) {
    super(errorCode);
    this.name = "ApiError";
    this.errorCode = errorCode;
    this.status = status;
  }
}

/**
 * By default every call is answered by the mock backend in lib/mock-api/
 * and the Gateway is never called. API_MOCK=off uses the real backend.
 */
const useMockApi = () => process.env.API_MOCK !== "off";

/** Loaded only when API_MOCK=on, so the mock code never runs otherwise. */
const mockApi = () => import("@/lib/mock-api");

/**
 * The signed-in user's access token. Undefined when there is none.
 * Exported for services that call Keycloak with the user's own token.
 */
export async function getAccessToken() {
  return (await readAuthToken())?.accessToken;
}

function buildUrl(path: string, params: ApiOptions["params"] = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  }
  const queryText = query.toString();
  return `${process.env.API_BASE_URL}${path}${queryText ? `?${queryText}` : ""}`;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  { params, headers: extraHeaders, ...init }: ApiOptions = {},
): Promise<T> {
  if (useMockApi()) {
    return (await mockApi()).mockRequest(method, path, body, params) as Promise<T>;
  }

  const requestHeaders = new Headers(extraHeaders);

  // /public/... paths need no sign in
  if (!path.startsWith("/public/")) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  // For a file upload, fetch must set the multipart Content-Type itself
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const url = buildUrl(path, params);

  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...init,
      method,
      headers: requestHeaders,
      body: isFormData
        ? body
        : body === undefined
          ? undefined
          : JSON.stringify(body),
    });
  } catch (error) {
    // The API could not be reached, so there is no response to read.
    // Says why, without the query, headers or body, so no token or secret is logged.
    const { message, cause } = error as Error & { cause?: { code?: string } };
    console.warn(
      `[api] could not reach ${method} ${path}: hasBaseUrl=${!!process.env.API_BASE_URL} reason=${cause?.code ?? message}`,
    );
    throw new ApiError("NETWORK_ERROR", 503);
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const errorCode = problem?.errorCode ?? `HTTP_${response.status}`;
    // The screen only shows fixed text, so the terminal running `npm run dev`
    // is where a failed call can be read. The whole URL is named here, so a
    // wrong API_BASE_URL shows up at once. Never the token, headers or body.
    //
    // warn, not error: the ApiError thrown below is the signal, and the caller
    // shows its own message for it. console.error would also raise the Next.js
    // dev overlay on a failure the screen has already handled, such as the API
    // being down.
    console.warn(`[api] ${method} ${url} -> ${response.status} ${errorCode}`);
    throw new ApiError(errorCode, response.status);
  }

  // Some calls, such as delete, return no content
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    // The call worked but the body is not JSON (a gateway page, plain text).
    // Reading on would throw a SyntaxError, which no caller expects, so this
    // becomes a normal ApiError. Never the body itself, so nothing leaks.
    console.warn(
      `[api] ${method} ${url} -> ${response.status} with a body that is not JSON`,
    );
    throw new ApiError("INVALID_RESPONSE", response.status);
  }
}

/**
 * A streaming call, for the chat endpoints that answer with
 * `text/event-stream`. The response is returned as it is, so the caller can
 * read the events while they arrive. A failure throws `ApiError`, like the
 * other calls.
 */
export async function streamPost(
  path: string,
  body: unknown,
  options: ApiOptions = {},
): Promise<Response> {
  if (useMockApi()) {
    return (await mockApi()).mockStream(path, body, options.signal ?? undefined);
  }

  const { params, headers: extraHeaders, ...init } = options;
  const requestHeaders = new Headers(extraHeaders);
  requestHeaders.set("Content-Type", "application/json");
  requestHeaders.set("Accept", "text/event-stream");

  if (!path.startsWith("/public/")) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const url = buildUrl(path, params);
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...init,
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(body),
    });
  } catch {
    console.warn(`[api] POST ${url} could not be reached`);
    throw new ApiError("NETWORK_ERROR", 503);
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const errorCode = problem?.errorCode ?? `HTTP_${response.status}`;
    console.warn(`[api] POST ${url} -> ${response.status} ${errorCode}`);
    throw new ApiError(errorCode, response.status);
  }

  return response;
}

/**
 * A GET that answers with a file (an image, a document), not JSON. The
 * response is returned as it is, so the caller can pass the bytes on. A
 * failure throws `ApiError`, like the other calls.
 */
export async function getFile(
  path: string,
  options: ApiOptions = {},
): Promise<Response> {
  if (useMockApi()) return (await mockApi()).mockFileOrRedirect();

  const { params, headers: extraHeaders, ...init } = options;
  const requestHeaders = new Headers(extraHeaders);

  if (!path.startsWith("/public/")) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const url = buildUrl(path, params);
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...init,
      method: "GET",
      headers: requestHeaders,
    });
  } catch {
    console.warn(`[api] GET ${path} could not be reached`);
    throw new ApiError("NETWORK_ERROR", 503);
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const errorCode = problem?.errorCode ?? `HTTP_${response.status}`;
    // 404 is normal here: it means there is no file (such as no photo yet).
    if (response.status !== 404) {
      console.warn(`[api] GET ${url} -> ${response.status} ${errorCode}`);
    }
    throw new ApiError(errorCode, response.status);
  }

  return response;
}

/**
 * A GET that the backend answers with a redirect (302). Returns the address it
 * points to, without following it. A failure throws `ApiError`, like the
 * other calls.
 */
export async function getRedirect(
  path: string,
  options: ApiOptions = {},
): Promise<string> {
  if (useMockApi()) return (await mockApi()).mockFileOrRedirect();

  const { params, headers: extraHeaders, ...init } = options;
  const requestHeaders = new Headers(extraHeaders);

  if (!path.startsWith("/public/")) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const url = buildUrl(path, params);
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...init,
      method: "GET",
      headers: requestHeaders,
      redirect: "manual",
    });
  } catch {
    console.warn(`[api] GET ${path} could not be reached`);
    throw new ApiError("NETWORK_ERROR", 503);
  }

  const location = response.headers.get("location");
  if (response.status >= 300 && response.status < 400 && location) {
    return new URL(location, url).toString();
  }

  const problem = await response.json().catch(() => null);
  const errorCode = problem?.errorCode ?? `HTTP_${response.status}`;
  console.warn(`[api] GET ${url} -> ${response.status} ${errorCode} (no redirect)`);
  throw new ApiError(errorCode, response.ok ? 502 : response.status);
}

/**
 * One function for each HTTP verb. Pass the path, not the full URL.
 *
 *   const bots = await api.get<ChatbotPage>("/api/chatbots", { params: { page: 0 } });
 *   const bot = await api.post<Chatbot>("/api/chatbots", { name });
 *   await api.delete(`/api/chatbots/${id}`, { confirmName });
 */
export const api = {
  get: <T>(path: string, options?: ApiOptions) =>
    request<T>("GET", path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: ApiOptions) =>
    request<T>("POST", path, body, options),
  put: <T>(path: string, body?: unknown, options?: ApiOptions) =>
    request<T>("PUT", path, body, options),
  patch: <T>(path: string, body?: unknown, options?: ApiOptions) =>
    request<T>("PATCH", path, body, options),
  delete: <T>(path: string, body?: unknown, options?: ApiOptions) =>
    request<T>("DELETE", path, body, options),
};
