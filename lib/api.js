let inMemoryAuthToken = null;

export function setAuthToken(token) {
  inMemoryAuthToken = token || null;
}

export function getAuthToken() {
  return inMemoryAuthToken;
}

function normalizeApiUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed === '/api' || trimmed.endsWith('/api')) {
    return trimmed;
  }
  return `${trimmed}/api`;
}

export function getApiBaseUrl() {
  if (typeof window !== 'undefined') {
    const configured = process.env.NEXT_PUBLIC_API_URL || '';
    const hostname = window.location.hostname;
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';

    if (!configured || configured === '/api') {
      return isLocalHost ? 'http://127.0.0.1:5000/api' : '/api';
    }

    if (!isLocalHost && configured.includes('localhost')) {
      return '/api';
    }

    return normalizeApiUrl(configured);
  }

  if (process.env.BACKEND_INTERNAL_URL) {
    return normalizeApiUrl(process.env.BACKEND_INTERNAL_URL);
  }

  return 'http://127.0.0.1:5000/api';
}

export function getSocketBaseUrl() {
  if (typeof window === 'undefined') return '';
  const configured = (process.env.NEXT_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');
  const hostname = window.location.hostname;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';

  if (!configured) {
    return isLocalHost ? 'http://127.0.0.1:5000' : window.location.origin;
  }

  if (!isLocalHost && configured.includes('localhost')) {
    return window.location.origin;
  }

  return configured;
}

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;

  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the Health Care server. Please verify your connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const tokenHeader = response.headers.get('set-auth-token');
  if (tokenHeader) {
    setAuthToken(tokenHeader);
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : null;

  if (!response.ok) {
    const message =
      payload?.message ||
      (response.status === 401
        ? 'Please sign in to continue.'
        : 'Request could not be completed.');
    throw new ApiError(message, response.status, payload?.code || 'API_ERROR', payload?.errors);
  }

  return payload;
}