# Fix It San Antonio — Web

fixitsanantonio.com: the landing page, the eligibility checklist, plans, FAQ,
privacy policy, plan terms and the account-deletion page the store listings
link to. Vite + React, prerendered, on Netlify. Same setup as the Water Boy site.

## Stack
- **Build:** Vite 5, prerendered per route (`scripts/prerender.mjs`)
- **UI:** React 18 + React Router 6
- **Motion:** framer-motion + Lenis smooth scroll, the same stack and timings as xtm-construction.com
- **Styling:** plain CSS per component in `src/styles/`, ported from xtmcon-web so the class
  names and tokens match. Tokens live in `src/styles/index.css`; light and dark mode
- **Fonts:** Space Grotesk (display) + Inter (text), self-hosted from `public/fonts` (same files as XTM)
- **API:** fixit-server at `VITE_API_URL` (include `/v1`)
- **Hosting:** Netlify (`public/_redirects`, `public/_headers`)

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
  from `fixitContent/legal`, edited in the XTM admin under Plans + content >
  Site copy and Legal pages. Components read it through `useCopy()`
  (`src/lib/copy.js`), whose `t()` fills tokens like `{price}` and `{phone}`
  from live data. Legal text is rendered by `components/RichText.jsx`.
- Only screen-reader landmark names and the studio credit stay in code.
- Hero photo: Annie Gray on Unsplash (Unsplash License). Crew photos: XTM's own jobs.

## Pages
| Route | Page |
| --- | --- |
| `/` | Hero with the checklist, how it works, what's covered, plans, the crew, FAQ, get started |
| `/privacy` | Privacy policy (App Store and Play listing link) |
| `/terms` | Plan terms, built from the content so prices and the guarantee can't drift |
| `/delete-account` | Account deletion steps and an email request (Play requirement) |
| `*` | 404 with a real 404 status on Netlify |

## Netlify
Build command `npm run build`, publish directory `dist`, environment variable
`VITE_API_URL=https://<fixit-server>.herokuapp.com/v1`. Point fixitsanantonio.com
at the site.
