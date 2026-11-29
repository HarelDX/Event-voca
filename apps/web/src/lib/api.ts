/** Thin HTTP client. Device + employee tokens are attached automatically. */
const DEVICE_KEY = 'ev.deviceToken';
const EMPLOYEE_KEY = 'ev.employeeToken';

function safeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* private mode – token lives for this tab only */
  }
}

let deviceToken = safeGet(DEVICE_KEY);
// Employee sessions are per-tab: a reload on a shared workstation returns to the PIN pad.
let employeeToken: string | null = null;
try {
  employeeToken = sessionStorage.getItem(EMPLOYEE_KEY);
} catch {
  /* ignore */
}

export const tokens = {
  get device() {
    return deviceToken;
  },
  get employee() {
    return employeeToken;
  },
  setDevice(t: string | null) {
    deviceToken = t;
    safeSet(DEVICE_KEY, t);
  },
  setEmployee(t: string | null) {
    employeeToken = t;
    try {
      if (t === null) sessionStorage.removeItem(EMPLOYEE_KEY);
      else sessionStorage.setItem(EMPLOYEE_KEY, t);
    } catch {
      /* ignore */
    }
  },
};

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

type Listener = (e: ApiError) => void;
const authListeners = new Set<Listener>();
/** Notified on 401/403 device errors so the shell can react to revocation. */
export function onAuthError(l: Listener) {
  authListeners.add(l);
  return () => authListeners.delete(l);
}

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (deviceToken) headers['x-device-token'] = deviceToken;
  if (employeeToken) headers['x-employee-token'] = employeeToken;
  const res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new ApiError(res.status, data?.error ?? `http_${res.status}`);
    if (res.status === 401 || res.status === 403) for (const l of authListeners) l(err);
    throw err;
  }
  return data as T;
}
