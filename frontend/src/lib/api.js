const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(
  /\/$/,
  ''
);

let inMemoryAccessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export function getAccessToken() {
  return inMemoryAccessToken;
}

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message || code || 'Request failed');
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const RETRYABLE_GATEWAY_STATUSES = new Set([502, 503, 504]);
const MAX_COLD_START_RETRIES = 2;
const COLD_START_DELAY_MS = 2000;

function isRemoteApiBase() {
  return !API_BASE_URL.includes('localhost') && !API_BASE_URL.includes('127.0.0.1');
}

function shouldRetryRequest(path, options) {
  if (!isRemoteApiBase()) return false;
  const method = (options.method || 'GET').toUpperCase();
  return method === 'GET' || method === 'HEAD' || path.startsWith('/api/auth/');
}

async function fetchWithColdStartRetry(url, fetchOptions, allowRetry) {
  const attempts = allowRetry ? MAX_COLD_START_RETRIES + 1 : 1;
  let lastError;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const res = await fetch(url, fetchOptions);
      if (allowRetry && attempt < attempts - 1 && RETRYABLE_GATEWAY_STATUSES.has(res.status)) {
        await new Promise((r) => setTimeout(r, COLD_START_DELAY_MS));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (!allowRetry || attempt >= attempts - 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, COLD_START_DELAY_MS));
    }
  }

  throw lastError;
}

export async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetchWithColdStartRetry(
        `${API_BASE_URL}/api/auth/refresh`,
        {
          method: 'POST',
          credentials: 'include',
        },
        isRemoteApiBase()
      );
      if (!res.ok) {
        inMemoryAccessToken = null;
        return null;
      }
      const data = await res.json();
      inMemoryAccessToken = data.accessToken || null;
      return data;
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiRequest(path, options = {}, { retryOn401 = true } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const res = await fetchWithColdStartRetry(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      headers,
      credentials: 'include',
    },
    shouldRetryRequest(path, options)
  );

  if (res.status === 401 && retryOn401 && !path.startsWith('/api/auth/login')) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
      const retryRes = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: 'include',
      });
      return parseResponse(retryRes);
    }
  }

  return parseResponse(res);
}

async function parseResponse(res) {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await res.json().catch(() => ({})) : await res.text();

  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload?.error || `HTTP_${res.status}`,
      payload?.message || 'Request failed.',
      payload?.details || null
    );
  }
  return payload;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
