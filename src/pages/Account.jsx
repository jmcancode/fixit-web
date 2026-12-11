import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Icon from '../components/Icon.jsx';
import SignInPanel from '../components/account/SignInPanel.jsx';
import MemberHome, { Skeleton } from '../components/account/MemberHome.jsx';
import { useCopy } from '../lib/copy.js';
import { useSession } from '../lib/session.js';
import { memberHint } from '../lib/firebase.js';
import { EASE } from '../lib/motion.jsx';
import '../styles/legal.css';
import '../styles/account.css';

// /account: sign in with the same account as the Fix It app and
// xtm-construction.com, then see the plan, requests and details. Kept out of
// search (noindex, not in the sitemap). Copy is Site copy > Member sign-in.
//
// The prerendered page is the sign-in card with its buttons switched off, so
// the first paint is complete. Once Firebase has loaded it either wakes the
// card up or swaps in the member's home. Someone who signed in here before
// sees a placeholder instead of the card in between.
export default function Account() {
  const { t, copy, legal } = useCopy();
  const a = copy.account;
  const session = useSession();
  const [returning, setReturning] = useState(false);

  useEffect(() => setReturning(memberHint()), []);

  let view = 'signIn';
  if (session.status === 'signedIn') view = 'home';
  else if (session.status === 'loading' && returning) view = 'wait';

  // Signed in, the page is the dashboard, laid out like
  // xtm-construction.com/dashboard. Signed out, it's the sign-in card.
  const home = view === 'home' || view === 'wait';

  return (
    <section className={home ? 'dash' : 'acct'}>
      <div className={home ? 'container' : 'container acct-inner'}>
        {!home && (
          <div className="acct-top">
            <Link to="/" className="legal-back acct-back">
              <Icon name="arrowLeft" size={14} />
              {t(legal.backLabel)}
            </Link>
            <span className="eyebrow">{t(a.eyebrow)}</span>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            {view === 'home' && <MemberHome session={session} />}
            {view === 'wait' && <Skeleton />}
            {view === 'signIn' && <SignInPanel session={session} ready={session.status === 'signedOut'} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
