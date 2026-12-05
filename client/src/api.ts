export interface Contact {
  _id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInput {
  name: string;
  email: string;
  phone: string;
}

export interface SessionUser {
  id: string;
  username: string;
  email: string;
}

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(next: string | null) {
  token = next;
}

export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError("Can't reach the server. Is the backend running?", 0);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    // The backend's error handler responds with { title, message, stackTrace }.
    const message =
      (data as { message?: string } | null)?.message?.trim() || `Request failed (${res.status})`;
    if (res.status === 401 && token && path !== "/users/login") onUnauthorized?.();
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string }>("/users/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (username: string, email: string, password: string) =>
    request<{ _id: string; email: string }>("/users/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/users/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    request<{ message: string }>("/users/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  current: () => request<SessionUser>("/users/current"),

  listContacts: () => request<Contact[]>("/contacts"),
  createContact: (input: ContactInput) =>
    request<Contact>("/contacts", { method: "POST", body: JSON.stringify(input) }),
  updateContact: (id: string, input: ContactInput) =>
    request<Contact>(`/contacts/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteContact: (id: string) => request<Contact>(`/contacts/${id}`, { method: "DELETE" }),
};

/** Reads the payload of the backend's JWT without verifying it (the server does that). */
export function decodeToken(jwt: string): { user: SessionUser; exp: number } | null {
  try {
    const part = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(part)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );
    const payload = JSON.parse(json);
    if (!payload?.user?.id || typeof payload.exp !== "number") return null;
    return { user: payload.user, exp: payload.exp };
  } catch {
    return null;
  }
}
