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
  // This browser as a push device (src/lib/webPush.js), or forget it.
  saveDevice: (token, id, body) =>
    request(`/me/devices/${encodeURIComponent(id)}`, { method: 'PUT', body, token }).then((d) => d.device),
  removeDevice: (token, id) =>
    request(`/me/devices/${encodeURIComponent(id)}`, { method: 'DELETE', token }).then((d) => d.device),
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
  // The same account's XTM Construction side, so /account shows what
  // xtm-construction.com/dashboard shows: project requests and messages.
  myProjects: (token) => request('/me/projects', { token }).then((d) => d.projects || []),
  createProject: (token, body) =>
    request('/me/projects', { method: 'POST', body, token }).then((d) => d.project),
  myMessages: (token) => request('/me/messages', { token }).then((d) => d.messages || []),
  myMessage: (token, id) =>
    request(`/me/messages/${encodeURIComponent(id)}`, { token }).then((d) => d.message),
  replyToMessage: (token, id, body) =>
    request(`/me/messages/${encodeURIComponent(id)}/replies`, { method: 'POST', body: { body }, token }).then(
      (d) => d.message,
    ),
  // Deletes the login for both sites and the app, cancels the plan, and
  // removes the profile and Home Plan requests.
  deleteMe: (token) => request('/me', { method: 'DELETE', token }),
  // Quotes and invoices the crew sent. Invoices are paid on Stripe's page.
  myDocuments: (token) => request('/me/documents', { token }),
  // body: { useSavedSignature: true } or { signature, signerName }.
  approveQuote: (token, id, body = {}) =>
    request(`/me/estimates/${encodeURIComponent(id)}/approve`, { method: 'POST', body, token }),
  // The Home Maintenance Plan Agreement: the member's state (current
  // agreement, saved signature, needsSignature), the text to read before
  // signing, signing it, and one signed copy.
  myAgreement: (token) => request('/me/agreement', { token, cache: 'no-store' }),
  agreementPreview: (token, { plan, interval } = {}) => {
    const q = new URLSearchParams();
    if (plan) q.set('plan', plan);
    if (interval) q.set('interval', interval);
    const qs = q.toString();
    return request(`/me/agreement/preview${qs ? `?${qs}` : ''}`, { token, cache: 'no-store' });
  },
  signAgreement: (token, body) => request('/me/agreement', { method: 'POST', body: { platform: 'web', ...body }, token }),
  agreement: (token, id) =>
    request(`/me/agreements/${encodeURIComponent(id)}`, { token, cache: 'no-store' }).then((d) => d.agreement),
  declineQuote: (token, id, reason) =>
    request(`/me/estimates/${encodeURIComponent(id)}/decline`, {
      method: 'POST',
      body: { reason: reason?.trim() || undefined },
      token,
    }),
};

export default api;
