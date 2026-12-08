import type { CarModelData, Quote, SavedConfiguration, User } from "./types";

const TOKEN_KEY = "carconfig_token";

// localStorage can throw (private mode, blocked storage), so every access is wrapped.
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, detail: unknown) {
    super(typeof detail === "string" ? detail : `Request failed (${status})`);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof URLSearchParams)) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(path, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.detail ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  getModel: (slug: string) => request<CarModelData>(`/api/models/${slug}`),

  quote: (slug: string, optionCodes: string[]) =>
    request<Quote>(`/api/models/${slug}/quote`, {
      method: "POST",
      body: JSON.stringify({ option_codes: optionCodes }),
    }),

  saveConfiguration: (slug: string, optionCodes: string[]) =>
    request<SavedConfiguration>("/api/configurations", {
      method: "POST",
      body: JSON.stringify({ model_slug: slug, option_codes: optionCodes }),
    }),

  getConfiguration: (code: string) => request<SavedConfiguration>(`/api/configurations/${code}`),

  myConfigurations: () => request<SavedConfiguration[]>("/api/me/configurations"),

  register: (email: string, password: string) =>
    request<User>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  // OAuth2 login expects a form, not JSON
  login: (email: string, password: string) =>
    request<{ access_token: string }>("/api/auth/login", {
      method: "POST",
      body: new URLSearchParams({ username: email, password }),
    }),

  me: () => request<User>("/api/auth/me"),
};
