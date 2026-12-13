# Fix It San Antonio — Web

fixitsanantonio.com: the landing page, the eligibility checklist, plans, FAQ,
privacy policy, plan terms and the account-deletion page the store listings
link to. Vite + React, prerendered, on Firebase Hosting (site `fixitsanantonio` in the
xtm-construction project, next to xtm-construction.com).

## Stack
- **Build:** Vite 5, prerendered per route (`scripts/prerender.mjs`)
- **UI:** React 18 + React Router 6
- **Motion:** framer-motion + Lenis smooth scroll, the same stack and timings as xtm-construction.com
- **Styling:** plain CSS per component in `src/styles/`, ported from xtmcon-web so the class
  names and tokens match. Tokens live in `src/styles/index.css`; light and dark mode
- **Fonts:** Space Grotesk (display) + Inter (text), self-hosted from `public/fonts` (same files as XTM)
- **API:** fixit-server at `VITE_API_URL` (include `/v1`)
- **Accounts:** Firebase Auth (email, Apple, Google) in the xtm-construction project, the
  same accounts as the Fix It app and xtm-construction.com. Loaded only on `/account`
- **Hosting:** Firebase Hosting (`firebase.json`: headers, caching, clean URLs)

## Getting started
```bash
cp .env.example .env       # VITE_API_URL=http://localhost:4000/v1
npm install
npm run dev                # http://localhost:3000
npm run build              # sync content, build, prerender -> dist/
```

## Content comes from the API
Every word on the page lives in Firestore (`fixitContent/*`, served by
`GET /v1/content`): checklist and threshold, plans and prices, FAQ, all site
copy, the legal pages, page titles, phone, store links, the announcement banner.

- `npm run build` first snapshots the live content into `src/content/fallback.json`,
  so the prerendered HTML and the JSON-LD carry current prices and copy.
- After load the page fetches live content again, so an edit shows without a
  rebuild. If the API is down the page keeps the snapshot.
- The footer's "Get the app" card shows the official App Store and Google Play
  badges for whichever store links are set (`config.links.appStore` /
  `playStore`, in the admin's Mobile app tab). With no link, no badge; with
  neither, no card. Its heading and line are Site copy › Footer.

## Design and motion
The page follows xtm-construction.com section for section, so the two sites
read as one brand. When XTM's design changes, the matching file here is:

| Section | Here | XTM source |
| --- | --- | --- |
| Header, theme toggle | `Navigation.jsx`, `NavBar.css` | `Navigation.jsx`, `NavBar.css` |
| Hero (photo parallax, word rise, glass card) | `Hero.jsx`, `Hero.css` | `Hero.jsx`, `Hero.css` |
| How it works (words light up on scroll) | `HowItWorks.jsx`, `about.css` | `AboutUs.jsx`, `about.css` |
| What's covered (pinned sideways strip) | `Covered.jsx`, `covered.css` | `ServicesCarousel.jsx`, `service.css` |
| Crew (parallax photo tiles) | `Crew.jsx`, `gallery.css` | `ImageGallery.jsx`, `gallery.css` |
| Get started | `Start.jsx`, `start.css` | `Contact.jsx`, `contact.css` |
| Footer | `Footer.jsx`, `footer.css` | `Footer.jsx`, `footer.css` |

- The hero entrance is CSS keyframes so it plays from the prerendered HTML on
  first paint. Everything else is framer-motion.
- Reduced motion turns off Lenis, the entrance and every scroll-linked effect,
  and the pinned strip becomes a plain grid. Without JavaScript all content shows.
- Every word on the page comes from `fixitContent/landing`, and the legal pages
  from `fixitContent/legal`, edited in the XTM admin under Fix It San Antonio >
  Landing page (Site copy, FAQ and Legal pages tabs). Components read it
  through `useCopy()` (`src/lib/copy.js`), whose `t()` fills tokens like
  `{price}` and `{phone}` from live data. Legal text is rendered by
  `components/RichText.jsx`.
- Only screen-reader landmark names and the studio credit stay in code.
- Hero photo: Annie Gray on Unsplash (Unsplash License). Crew photos: XTM's own jobs.

## Pages
| Route | Page |
| --- | --- |
| `/` | Hero with the checklist, how it works, what's covered, plans, the crew, FAQ, get started |
| `/privacy` | Privacy policy (App Store and Play listing link) |
| `/terms` | Plan terms, built from the content so prices and the guarantee can't drift |
| `/delete-account` | Account deletion steps and an email request (Play requirement) |
| `/account` | Member sign-in (Apple, Google, email), then plan, requests and details. No plan yet: pick one (monthly or yearly) and pay on Stripe Checkout; `?plan=` preselects it (the plan cards link here). Noindex, not in the sitemap |
| `*` | 404 with a real 404 status (Firebase Hosting serves `dist/404.html`) |

## Search and AI answers
Everything a search engine or an AI assistant reads is built from the same content
snapshot as the pages, at build time, so it can't drift from what the site shows.

| File | What it carries |
| --- | --- |
| Prerendered HTML | Every route as static HTML; assistants that don't run JavaScript get the full page |
| JSON-LD (`src/lib/seo.js`) | XTM Construction with the same `@id` as on xtm-construction.com, the Fix It brand, the plan as a Service with an Offer per plan and billing period (visits, response target, discount), and the FAQ word for word |
| `/llms.txt`, `/llms-full.txt` (`src/lib/llms.js`) | The plans with every number, what's covered, limits, exclusions, rates and the FAQ in Markdown; the full file adds the plan terms |
| `public/robots.txt` | Open to all, with the AI search, assistant and training crawlers named |
| `public/og-cover.jpg` | The 1200 x 630 share card |
| `public/<key>.txt` | The IndexNow key. `npm run deploy` ends with `npm run indexnow`, which submits the sitemap's URLs to Bing and the other IndexNow engines |

Copy the owner publishes shows to visitors within a minute, but the prerendered HTML,
JSON-LD and llms.txt only change on the next `npm run deploy`. Redeploy after a copy
or price change so search engines and assistants see it too.

## Deploy
```bash
npm run deploy     # build, firebase deploy --only hosting (site fixitsanantonio), then IndexNow
```
The build reads `.env` (`VITE_API_URL` plus the `VITE_FIREBASE_*` keys; without them
`/account` says sign-in is unavailable) and `.env.production`, which sets the sign-in
domain to fixitsanantonio.com. fixitsanantonio.com and www are connected in Firebase
Hosting > fixitsanantonio > Add custom domain.

Sign-in with Apple and Google needs:
- fixitsanantonio.com and www in Firebase Authentication > Settings > Authorized domains
- `https://fixitsanantonio.com/__/auth/handler` as a return URL on the Apple Services ID
  `com.xtmconstruction.web`, and as a redirect URI on the Google OAuth web client

Until fixitsanantonio.com is live, sign-in from the production build fails, because the
pop-up goes to fixitsanantonio.com. Local dev (`npm run dev`) is unaffected.
# fixit-web

## Installable app and web push

- `public/manifest.webmanifest` and `public/sw.js` make the site installable. It opens to
  `/account`. The worker serves `offline.html` with no connection, caches
  built files under `/assets` and `/fonts`, and never caches pages or API calls.
- Web push: `src/lib/webPush.js` gets a Firebase Cloud Messaging token with
  `VITE_WEB_PUSH_KEY` (Firebase console > Project settings > Cloud Messaging >
  Web Push certificates, public key; the same key on both sites) and registers
  the browser with fixit-server as a `web` device. `public/sw.js` shows each push
  and opens the page for its `type`. Members turn it on in /account > Notifications.
- iPhone and iPad only allow web push from the Home Screen (Share > Add to Home
  Screen, then open it from there). The page says so instead of the button.
- `npm run test:sw` checks where each push opens.

