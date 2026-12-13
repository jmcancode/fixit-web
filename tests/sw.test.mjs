// The service worker (public/sw.js) in a sandbox: where each push opens, and
// what a push and a click do. Run: npm run test:sw
import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

function load(file, host) {
  const listeners = {};
  const shown = [];
  const posted = [];
  const opened = [];
  const self = {
    location: new URL(`https://${host}/sw.js`),
    addEventListener: (t, fn) => (listeners[t] = fn),
    skipWaiting: () => Promise.resolve(),
    clients: {
      claim: () => Promise.resolve(),
      matchAll: async () => self.__wins,
      openWindow: async (u) => opened.push(u),
    },
    registration: { showNotification: async (title, opts) => shown.push({ title, ...opts }) },
    __wins: [],
  };
  const ctx = { self, URL, caches: {}, fetch: () => {}, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  const fire = async (type, event) => {
    let p;
    event.waitUntil = (x) => (p = x);
    listeners[type](event);
    await p;
  };
  return { ctx, fire, shown, posted, opened, self };
}

const pushEvent = (data, notification = { title: 'T', body: 'B' }) => ({ data: { json: () => ({ notification, data }) } });


test('pushes open the right page and show every time', async () => {
  const sw = load(new URL('../public/sw.js', import.meta.url), 'fixitsanantonio.com');
  const r = sw.ctx.routeFor;
  assert.equal(r({ type: 'request', requestId: 'r1' }), '/account');
  assert.equal(r({ type: 'billing' }), '/account');
  assert.equal(r({ type: 'xtm-update', url: 'https://xtm-construction.com/dashboard', messageId: 'c1' }), '/account?message=c1');
  assert.equal(r({ type: 'outreach', open: 'plans' }), '/#plans');
  assert.equal(r({ type: 'outreach', url: 'https://example.com/deal' }), 'https://example.com/deal');
  assert.equal(r({ type: 'outreach', url: 'javascript:alert(1)' }), '/account');
  assert.equal(r({ type: 'something-new' }), '/account');
  await sw.fire('push', pushEvent({ type: 'request', requestId: 'r1' }, { title: 'Visit moved', body: 'Leaky faucet is now Fri.' }));
  assert.deepEqual(
    { title: sw.shown[0].title, body: sw.shown[0].body, tag: sw.shown[0].tag, url: sw.shown[0].data.url, icon: sw.shown[0].icon },
    { title: 'Visit moved', body: 'Leaky faucet is now Fri.', tag: 'request-r1', url: '/account', icon: '/icons/icon-192.png' },
  );
  // Click with no tab open: opens a window. With one open: focus + tell it.
  let closed = false;
  await sw.fire('notificationclick', { notification: { close: () => (closed = true), data: { url: '/account?message=c1' } } });
  assert.ok(closed);
  assert.deepEqual(sw.opened, ['https://fixitsanantonio.com/account?message=c1']);
  const msgs = [];
  sw.self.__wins = [{ url: 'https://fixitsanantonio.com/', focus: async () => {}, postMessage: (m) => msgs.push(m) }];
  await sw.fire('notificationclick', { notification: { close() {}, data: { url: '/account' } } });
  assert.deepEqual(JSON.parse(JSON.stringify(msgs.at(-1))), { type: 'fixit-open', url: '/account' });
  // A push while a tab is open: still shown (Safari requires it), and the tab hears it.
  await sw.fire('push', pushEvent({ type: 'billing' }));
  assert.equal(msgs.at(-1).type, 'fixit-push');
  assert.equal(sw.shown.length, 2);
});
