import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAuth, setMemberHint } from './firebase.js';
import { forgetBrowser } from './webPush.js';

const PROVIDER_LABEL = { apple: 'Apple', google: 'Google' };

/**
 * The signed-in member on /account, and every way to sign in.
 *
 * status: 'loading' (also on the server and the first client render, so the
 * prerendered page hydrates cleanly) | 'signedOut' | 'signedIn' | 'unavailable'
 *
 * Accounts are one per email across the app and both sites. If someone uses
 * Apple or Google with an email that already has an account made another way,
 * Firebase refuses; the credential is held (`pending`) and linked as soon as
 * they sign in the way they did before, exactly as the app does it.
 */
export function useSession() {
  const [state, setState] = useState({ status: 'loading', user: null });
  const [pending, setPending] = useState(null);
  const fb = useRef(null);
  const pendingRef = useRef(null);
  // While a new email account is being named, hold the signed-in state back so
  // the member home doesn't ask fixit-server for a profile before it has a name.
  const holdRef = useRef(false);

  useEffect(() => {
    let alive = true;
    let unsub = () => {};
    loadAuth()
      .then((loaded) => {
        if (!alive) return;
        fb.current = loaded;
        unsub = loaded.A.onAuthStateChanged(loaded.auth, (user) => {
          if (holdRef.current && user) return;
          setMemberHint(Boolean(user));
          setState({ status: user ? 'signedIn' : 'signedOut', user });
        });
      })
      .catch(() => alive && setState({ status: 'unavailable', user: null }));
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  const clearPending = useCallback(() => {
    pendingRef.current = null;
    setPending(null);
  }, []);

  const consumePending = useCallback(
    async (user) => {
      const held = pendingRef.current;
      if (!held || !user) return;
      try {
        await fb.current.A.linkWithCredential(user, held.credential);
      } catch {
        // Already linked to another account: nothing safe to merge.
      } finally {
        clearPending();
      }
    },
    [clearPending],
  );

  const signInWith = useCallback(
    async (id) => {
      const { auth, A } = fb.current;
      let provider;
      if (id === 'google') {
        provider = new A.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
      } else {
        provider = new A.OAuthProvider('apple.com');
        provider.addScope('email');
        provider.addScope('name');
        provider.setCustomParameters({ locale: 'en' });
      }
      try {
        const result = await A.signInWithPopup(auth, provider);
        await consumePending(result.user);
      } catch (err) {
        if (err?.code === 'auth/account-exists-with-different-credential') {
          const credential =
            id === 'google' ? A.GoogleAuthProvider.credentialFromError(err) : A.OAuthProvider.credentialFromError(err);
          if (credential) {
            const email = err.customData?.email || null;
            pendingRef.current = { provider: id, email, credential };
            setPending({ provider: PROVIDER_LABEL[id], email });
          }
        }
        throw err;
      }
    },
    [consumePending],
  );

  const signInWithEmail = useCallback(
    async (email, password) => {
      const { auth, A } = fb.current;
      const result = await A.signInWithEmailAndPassword(auth, email.trim(), password);
      await consumePending(result.user);
    },
    [consumePending],
  );

  const createAccount = useCallback(
    async ({ name, email, password }) => {
      const { auth, A } = fb.current;
      holdRef.current = true;
      try {
        const result = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name?.trim()) {
          await A.updateProfile(result.user, { displayName: name.trim() }).catch(() => {});
          // fixit-server names the new profile from the token, so mint one that has it.
          await result.user.getIdToken(true).catch(() => {});
        }
        await consumePending(result.user);
      } finally {
        holdRef.current = false;
        const user = auth.currentUser;
        setMemberHint(Boolean(user));
        setState({ status: user ? 'signedIn' : 'signedOut', user });
      }
    },
    [consumePending],
  );

  const resetPassword = useCallback((email) => fb.current.A.sendPasswordResetEmail(fb.current.auth, email.trim()), []);
  // This browser stops getting the member's pushes before the session ends.
  const signOut = useCallback(async () => {
    const user = fb.current.auth.currentUser;
    if (user) await forgetBrowser(await user.getIdToken().catch(() => null)).catch(() => {});
    return fb.current.A.signOut(fb.current.auth);
  }, []);
  // Quotes sent to this email before the account existed show once it's verified.
  const verifyEmail = useCallback(() => fb.current.A.sendEmailVerification(fb.current.auth.currentUser), []);

  return {
    ...state,
    pending,
    clearPending,
    signInWithApple: () => signInWith('apple'),
    signInWithGoogle: () => signInWith('google'),
    signInWithEmail,
    createAccount,
    resetPassword,
    signOut,
    verifyEmail,
  };
}

// Closing the pop-up, or starting a second one, isn't worth a message.
export const quietAuthError = (code) =>
  code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled';

/** Which Site copy > Member sign-in message explains a Firebase error. */
export const authErrorKey = (code) =>
  ({
    'auth/invalid-credential': 'errWrongLogin',
    'auth/wrong-password': 'errWrongLogin',
    'auth/invalid-login-credentials': 'errWrongLogin',
    'auth/user-not-found': 'errNoAccount',
    'auth/email-already-in-use': 'errEmailInUse',
    'auth/weak-password': 'errWeakPassword',
    'auth/too-many-requests': 'errTooMany',
    'auth/network-request-failed': 'errNetwork',
    'auth/popup-blocked': 'errPopupBlocked',
  })[code] || 'errGeneric';
