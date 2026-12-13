// Web push for fixitsanantonio.com.
//
// The service worker (public/sw.js) shows pushes and opens what they're about.
// This side asks the browser for permission, gets a Firebase Cloud Messaging
// token, and registers this browser with fixit-server as one of the member's
// devices (users/{uid}.devices.{id}, platform `web`, site `fixit`), the same
// way the app registers a phone. Turning it off, or signing out, forgets it.
//
// iPhone and iPad only allow web push once the site is on the Home Screen and
// opened from there, so on those it asks for that first.
import { api } from './api.js';
import { loadApp } from './firebase.js';
import { version } from '../../package.json';

const KEY = import.meta.env.VITE_WEB_PUSH_KEY;
const SITE = 'fixit';
const DEVICE = 'fixit-push-device';
const ON = 'fixit-push-on';

const store = {
  get: (k) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      if (v == null) window.localStorage.removeItem(k);
      else window.localStorage.setItem(k, v);
    } catch {
      // Storage blocked: push still works this visit.
    }
  },
};

const browser = () => typeof window !== 'undefined' && typeof navigator !== 'undefined';

export const isIOS = () =>
  browser() &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export const isStandalone = () =>
  browser() &&
  (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);

const supported = () =>
  browser() && Boolean(KEY) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/**
 * Where this browser stands:
 *   'unsupported'  no web push here (or no key in this build)
 *   'install'      iPhone or iPad in Safari: add to Home Screen first
 *   'blocked'      the visitor said no; only browser settings can undo it
 *   'off' | 'on'
 */
export function pushState() {
  if (!browser()) return 'unsupported';
  if (isIOS() && !isStandalone()) return 'install';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && store.get(ON) === '1' ? 'on' : 'off';
}

/** Registers the service worker. Called once on load (src/main.jsx). */
export function registerServiceWorker() {
  if (!browser() || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // No worker: the site still works, without offline or push.
  });
}

function deviceId() {
  let id = store.get(DEVICE);
  if (!id) {
    const rand =
      globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    id = `web-${rand}`;
    store.set(DEVICE, id);
  }
  return id;
}

function describe() {
  const ua = navigator.userAgent;
  const name = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /iPhone|iPod/.test(ua)
    ? 'iPhone'
    : isIOS()
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Mac OS X/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : 'Linux';
  const version = (ua.match(new RegExp(`${name === 'Edge' ? 'Edg' : name}/(\\d+)`)) || [])[1];
  const type = os === 'iPad' ? 'Tablet' : os === 'iPhone' || /Mobi/.test(ua) ? 'Handset' : 'Desktop';
  return { model: `${name} on ${os}`, osVersion: `${name}${version ? ` ${version}` : ''} on ${os}`.slice(0, 40), type };
}

function report(fcmToken) {
  const d = describe();
  return {
    platform: 'web',
    site: SITE,
    standalone: isStandalone(),
    osVersion: d.osVersion,
    model: d.model,
    deviceType: d.type,
    appVersion: String(version || '1.0.0').slice(0, 20),
    buildNumber: 'web',
    locale: navigator.language || undefined,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined,
    ...(fcmToken ? { fcmToken } : {}),
    permissions: {
      notifications:
        Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'not_asked',
    },
  };
}

async function tokenFor() {
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const [app, M] = await Promise.all([loadApp(), import('firebase/messaging')]);
  if (!(await M.isSupported())) throw new Error('unsupported');
  return M.getToken(M.getMessaging(app), { vapidKey: KEY, serviceWorkerRegistration: reg });
}

/**
 * Turn push on for this browser. Call from a tap: browsers only show the
 * permission prompt for one. `idToken` is the member's Firebase ID token.
 * Resolves to the new state.
 */
export async function enablePush(idToken) {
  if (!supported()) return 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
  const token = await tokenFor();
  await api.saveDevice(idToken, deviceId(), report(token));
  store.set(ON, '1');
  return 'on';
}

/** Turn push off for this browser only. The member's phones keep theirs. */
export async function disablePush(idToken) {
  store.set(ON, null);
  await api.removeDevice(idToken, deviceId()).catch(() => {});
  try {
    const [app, M] = await Promise.all([loadApp(), import('firebase/messaging')]);
    await M.deleteToken(M.getMessaging(app));
  } catch {
    // Nothing to delete.
  }
  return pushState();
}

/**
 * On each signed-in visit: if push is on here, send the current token (Firebase
 * rotates them) so the server keeps reaching this browser.
 */
export async function syncPush(idToken) {
  if (pushState() !== 'on') return;
  try {
    await api.saveDevice(idToken, deviceId(), report(await tokenFor()));
  } catch {
    // Next visit tries again.
  }
}

/** Before signing out: this browser stops getting this member's pushes. */
export async function forgetBrowser(idToken) {
  if (store.get(ON) !== '1') return;
  await disablePush(idToken).catch(() => {});
}

/**
 * Messages from the service worker: a push arrived (refresh what's on screen),
 * or a notification was clicked while the site was open (go there).
 */
export function listenToWorker({ onPush, onOpen }) {
  if (!browser() || !('serviceWorker' in navigator)) return () => {};
  const handler = (e) => {
    if (e.data?.type === 'fixit-push') onPush?.(e.data.data || {});
    if (e.data?.type === 'fixit-open' && typeof e.data.url === 'string' && e.data.url.startsWith('/')) {
      onOpen?.(e.data.url);
    }
  };
  navigator.serviceWorker.addEventListener('message', handler);
  return () => navigator.serviceWorker.removeEventListener('message', handler);
}
