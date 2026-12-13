// Firebase Auth for the member area, and Messaging for web push (the token
// only; fixit-server sends). Both load on demand from /account, so the landing
// page never downloads them.
//
// Same Firebase project as the Fix It app and xtm-construction.com
// (xtm-construction), so members sign in here with the account they already
// have: email, Apple or Google. The site never reads Firestore; everything a
// member sees comes from fixit-server with their ID token.

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  // Web push needs the sender id to get a token.
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};

export const authConfigured = Boolean(config.apiKey && config.authDomain && config.projectId);

let loading = null;

/** @returns {Promise<{ auth: import('firebase/auth').Auth, A: typeof import('firebase/auth') }>} */
export function loadAuth() {
  if (!authConfigured) {
    return Promise.reject(Object.assign(new Error('Firebase is not configured'), { code: 'fixit/not-configured' }));
  }
  if (!loading) {
    loading = Promise.all([import('firebase/app'), import('firebase/auth')]).then(([appMod, A]) => {
      const app = appMod.getApps()[0] || appMod.initializeApp(config);
      let auth;
      try {
        auth = A.initializeAuth(app, {
          persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence],
          popupRedirectResolver: A.browserPopupRedirectResolver,
        });
      } catch {
        auth = A.getAuth(app); // already initialised (hot reload)
      }
      return { auth, A };
    });
  }
  return loading;
}

// A one-word hint, so the header can say "My account" instead of "Sign in"
// without loading Firebase on every page. Never used for anything that matters.
const HINT = 'fixit-member';
export const memberHint = () => {
  try {
    return window.localStorage.getItem(HINT) === '1';
  } catch {
    return false;
  }
};
export const setMemberHint = (on) => {
  try {
    if (on) window.localStorage.setItem(HINT, '1');
    else window.localStorage.removeItem(HINT);
    window.dispatchEvent(new Event('fixit-member'));
  } catch {
    // Storage blocked: the header just keeps saying Sign in.
  }
};

/** The Firebase app, for Messaging. Same instance Auth uses. */
export async function loadApp() {
  await loadAuth();
  const { getApps } = await import('firebase/app');
  return getApps()[0];
}
