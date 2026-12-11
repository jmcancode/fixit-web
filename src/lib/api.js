// Fetch wrapper for fixit-server. Same shape as the Water Boy site's api.js.
// Member calls (/account) send the Firebase ID token as a bearer token, the
// same way the app does.

const BASE = import.meta.env.VITE_API_URL;
if (!BASE && import.meta.env.PROD && typeof window !== 'undefined') {
  console.error(
    '[api] VITE_API_URL is not set, so live content is off and the page shows the ' +
      'build-time snapshot. Set VITE_API_URL (include /v1) at build time.',
  );
}

async function request(path, { method = 'GET', body, signal, token, cache } = {}) {
  if (!BASE) throw new Error('VITE_API_URL is not set');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal,
    cache,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.error?.details;
    throw err;
  }
  return data;
}

export const api = {
  getContent: (opts) => request('/content', opts),
  // Server-Sent Events: each publish, live (src/lib/content.jsx listens).
  contentStreamUrl: () => (BASE ? `${BASE}/content/stream` : null),
  // Member area. Each takes a fresh ID token from the signed-in user.
  me: (token) => request('/me', { token }).then((d) => d.user),
  updateMe: (token, body) => request('/me', { method: 'PATCH', body, token }).then((d) => d.user),
  myRequests: (token) => request('/me/requests', { token }).then((d) => d.requests || []),
  // Stripe's billing portal; it sends the member back to `returnUrl`.
  billingPortal: (token, body = {}) =>
    request('/billing/portal', { method: 'POST', body, token }).then((d) => d.portal),
  // Web sign-up: a Stripe Checkout page for { plan, interval, returnUrl }.
  billingCheckout: (token, body) =>
    request('/billing/checkout', { method: 'POST', body, token }).then((d) => d.checkout),
  // Back from Checkout: { sessionId } syncs the new plan right away.
  billingConfirm: (token, body) =>
    request('/billing/checkout/confirm', { method: 'POST', body, token }).then((d) => d.checkout),
};

export default api;
