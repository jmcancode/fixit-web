// Starting copy for every word on fixitsanantonio.com, and the map the XTM
// admin's Site copy and Legal pages tabs are built from.
//
// The owner edits all of this in the admin; what is here is the copy a fresh
// install starts with and what any field falls back to when it has never been
// published. Written to one voice: plain, warm, specific, verbs on buttons, the
// same word for the same thing everywhere (plan, visit, crew, checklist).
//
// Tokens. Text in {braces} is filled in on the site from live data, so a price
// or phone number is never typed twice and can't drift:
//   {brand} {operator} {phone} {email} {price} {days} {categories}
//   {categoryNames} {threshold} {disclaimer} {year}
// A few fields add their own ({plan}, {count}); the field's hint says so.
// In legal page sections, {plans} on its own line becomes the list of open
// plans with their prices.

export const TOKENS = [
  { token: '{brand}', means: 'Brand name (Business info)' },
  { token: '{operator}', means: 'Operated by (Business info)' },
  { token: '{phone}', means: 'Support phone' },
  { token: '{email}', means: 'Support email' },
  { token: '{price}', means: 'Lowest price of an open plan, like $75' },
  { token: '{days}', means: 'Workmanship guarantee in days' },
  { token: '{categories}', means: 'How many checklist categories there are' },
  { token: '{categoryNames}', means: 'The checklist categories, listed' },
  { token: '{threshold}', means: 'Checks needed before a plan fits' },
  { token: '{disclaimer}', means: 'Fine print from the Plans tab' },
  { token: '{year}', means: 'The current year' },
];

/* ------------------------------------------------------------------------ */
/* Site copy (fixitContent/landing)                                         */
/* ------------------------------------------------------------------------ */

export const LANDING_DEFAULTS = {
  nav: {
    label: 'Home Plan',
    howLink: 'How it works',
    coveredLink: "What's covered",
    plansLink: 'Plans',
    faqLink: 'FAQ',
    callLabel: 'Call {phone}',
  },

  // hero, steps and closing keep their original shape: the app reads hero.
  hero: {
    eyebrow: 'XTM Construction · San Antonio, TX',
    titleLine1: 'The small stuff,',
    titleLine2: 'handled.',
    subtitle:
      'One flat monthly plan for the leaky faucets, sticky doors and flickering lights you keep putting off. You call. We show up.',
    primaryCta: 'Check my home',
  },

  heroMeta: {
    priceValue: '{price}/mo',
    priceLabel: 'Starting price',
    categoriesLabel: 'Categories covered',
    guaranteeValue: '{days} days',
    guaranteeLabel: 'Workmanship guarantee',
    scrollLabel: 'Scroll',
  },

  checklistCard: {
    countLabel: 'checked',
    cta: 'See plans',
  },

  how: {
    eyebrow: 'How it works',
    statement:
      'Every home keeps a list. A faucet that drips, a door that sticks, a light that flickers. Fix It is one flat monthly plan that sends an insured XTM crew to clear it, so the list stops following you around.',
  },

  steps: [
    {
      title: 'Check your list',
      body: 'Go room by room and tick what needs fixing. {threshold} or more checks means a plan fits your home.',
    },
    {
      title: 'Pick a plan',
      body: 'One flat monthly price, starting at {price}.',
    },
    {
      title: 'Tap or call. We show up.',
      body: 'Request a fix in the app or call {phone}. An insured XTM crew handles it, licensed where the work requires it.',
    },
  ],

  covered: {
    eyebrow: "What's covered",
    title: '{categories} categories.',
    titleEm: 'One crew.',
    cardCta: 'Open in checklist',
  },

  plansSection: {
    eyebrow: 'Plans',
    title: 'Pick your',
    titleEm: 'plan.',
    openBadge: 'Open now',
    soonLabel: 'Coming soon',
    perMonth: '/ month',
    visitsLine: '{count} service visits a year',
    chooseCta: 'Start with {plan}',
    closedLabel: 'Not open yet',
    includedLabel: 'Every plan includes',
  },

  crew: {
    eyebrow: 'Who shows up',
    titleLine1: 'The same crew as',
    titleEm: 'XTM Construction.',
    lead: 'Fix It is run by XTM Construction, a general contractor building in San Antonio for over 20 years. These are recent XTM jobs.',
    linkLabel: 'See more at xtm-construction.com',
    items: [
      {
        image: '/crew/kitchen-floors.webp',
        tag: 'Remodel',
        title: 'Kitchen and floors',
        alt: 'Remodeled kitchen with a dark island and a glossy marble-look floor',
      },
      {
        image: '/crew/hardwood-floors.webp',
        tag: 'Flooring',
        title: 'Hardwood floors',
        alt: 'Living room with newly finished hardwood floors',
      },
      {
        image: '/crew/countertops.webp',
        tag: 'In progress',
        title: 'Countertops going in',
        alt: 'Crew setting a white countertop on a new kitchen island',
      },
      {
        image: '/crew/lighting.webp',
        tag: 'Lighting',
        title: 'Ceiling lights and fan',
        alt: 'Open-plan room with linear ceiling lights, a ceiling fan and glossy floors',
      },
      {
        image: '/crew/new-floor.webp',
        tag: 'Flooring',
        title: 'New floor going down',
        alt: 'Empty living room with new wood-look flooring and fresh paint',
      },
    ],
  },

  faqSection: {
    eyebrow: 'FAQ',
    title: 'Good',
    titleEm: 'questions.',
    lead: 'Still wondering about something? Call and ask.',
  },

  closing: {
    titleLine1: 'Ready to check',
    titleLine2: 'them all off?',
    body: 'Plans start at {price} a month. One call gets you set up.',
  },

  start: {
    eyebrow: 'Get started',
    phoneLabel: 'Phone',
    emailLabel: 'Email',
    operatorLabel: 'Run by',
    cardEyebrow: 'Start your plan',
    cardTitle: 'One call sets it up.',
    cardBody: 'We confirm your address, set up your plan and book your first visit.',
    priceRowLabel: 'Plans from',
    priceRowValue: '{price} a month',
    guaranteeRowLabel: 'Workmanship guarantee',
    guaranteeRowValue: '{days} days',
    areaRowLabel: 'Service area',
    area: 'San Antonio, TX',
    callCta: 'Call {phone}',
    emailCta: 'Email us',
    appStoreCta: 'App Store',
    playStoreCta: 'Google Play',
    appSoon: 'The Fix It app for iPhone and Android is on the way. Until then, call to start your plan.',
  },

  footer: {
    blurb: '{brand} is a home maintenance plan from {operator}, general contracting for homes and businesses in San Antonio.',
    planHeading: 'The plan',
    contactHeading: 'Contact',
    xtmHeading: 'XTM Construction',
    xtmSiteLink: 'xtm-construction.com',
    xtmServicesLink: 'All XTM services',
    area: 'San Antonio, TX',
    termsLink: 'Plan terms',
    privacyLink: 'Privacy policy',
    deleteLink: 'Delete account',
    rights: '© {year} {operator}. All rights reserved.',
    badge: 'Licensed & Insured · San Antonio, TX',
  },

  notFound: {
    eyebrow: '404',
    title: 'This page needs a fix.',
    titleEm: "The rest of the site doesn't.",
    summary: 'The link may be old or mistyped. Start with the checklist, or give us a call.',
    callCta: 'Call {phone}',
  },

  seo: {
    home: {
      title: '{brand} · Home maintenance plans by {operator}',
      description:
        'One flat monthly plan for leaky faucets, sticky doors, flickering lights and clogged gutters in San Antonio. Check your home in a minute. Plans from {price} a month.',
    },
    terms: {
      name: 'Plan terms',
      title: 'Plan terms · {brand}',
      description: "The terms of the {brand} home maintenance plans: what's covered, visits, billing and the workmanship guarantee.",
    },
    privacy: {
      name: 'Privacy policy',
      title: 'Privacy policy · {brand}',
      description: 'What {brand} and {operator} collect through the app and this site, why, and how to have it deleted.',
    },
    deleteAccount: {
      name: 'Delete your account',
      title: 'Delete your account · {brand}',
      description: 'How to delete your {brand} account and the data that goes with it, in the app or by request.',
    },
    notFound: {
      title: 'Page not found · {brand}',
    },
  },
};

/* ------------------------------------------------------------------------ */
/* Legal pages (fixitContent/legal)                                         */
/* ------------------------------------------------------------------------ */

export const LEGAL_DEFAULTS = {
  backLabel: 'Home Plan',
  updatedLabel: 'Last updated',
  // How {plans} lists each open plan in a section's text.
  plansLine: '**{plan}:** {planPrice} a month. {planBlurb}',

  terms: {
    eyebrow: 'Legal',
    title: 'Plan',
    titleEm: 'terms.',
    summary: 'How the {brand} plan works: what it covers, visits, the guarantee and billing.',
    updated: 'December 9, 2026',
    sections: [
      {
        heading: 'The plan',
        body: '{brand} is a home maintenance plan provided by {operator}. It covers the small repairs every home collects. It is not insurance and it is not a home warranty.\n\n{plans}',
      },
      {
        heading: "What's covered",
        body: 'Work in these categories: {categoryNames}. {disclaimer}',
      },
      {
        heading: 'Requests and visits',
        body: 'Request a fix in the app or by calling {phone}. We confirm a visit time with you. The crew is insured and licensed where the work requires it.',
      },
      {
        heading: 'Workmanship guarantee',
        body: 'If something we fixed fails within {days} days because of our work, we come back and fix it again at no charge.',
      },
      {
        heading: 'Billing',
        body: 'Plans are billed monthly at the price shown when you sign up. To cancel, email [{email}](mailto:{email}) or call {phone}.',
      },
      {
        heading: 'Your account',
        body: 'You can delete your account at any time. See [Delete your account](/delete-account). How we handle your information is in the [privacy policy](/privacy).',
      },
    ],
  },

  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy',
    titleEm: 'policy.',
    summary: 'What the {brand} app and this website collect, why, and how to delete it.',
    updated: 'December 9, 2026',
    sections: [
      {
        heading: 'Who we are',
        body: '{brand} is a home maintenance plan run by {operator}, a general contractor in San Antonio, Texas. This policy covers the {brand} app and this website. Questions go to [{email}](mailto:{email}).',
      },
      {
        heading: 'What we collect',
        body: '- **Your account:** name, email address and phone number.\n- **Your home:** the service address, access notes (gate codes, pets, parking) and any details you add so the crew comes prepared.\n- **Your requests:** what needs fixing, the room, your notes, your preferred time window and the photos you attach.\n- **Visit reports:** the crew\'s before and after photos, the materials used, their notes and the rating you give.\n- **Notifications:** a device token so we can send push notifications, and your notification settings.\n\nThe eligibility checklist on this website runs in your browser. Nothing you check here is sent to us.',
      },
      {
        heading: 'How we use it',
        body: 'To schedule and carry out the work you request, to tell you when a crew is on the way and when a job is done, to keep a record of the work on your home, and to answer you when you contact us. We do not sell your information or use it for advertising.',
      },
      {
        heading: 'Where it is kept',
        body: 'Account sign-in, your records and your photos are stored with Google Firebase (Firebase Authentication, Cloud Firestore and Cloud Storage). Photos are private and can only be opened by you and our crew through short-lived links.',
      },
      {
        heading: 'Your {operator} login',
        body: '{brand} uses the same login as xtm-construction.com. If you have an account there, you can sign in to the app with it, and deleting your {brand} account deletes that login too.',
      },
      {
        heading: 'Deleting your data',
        body: 'You can delete your account and everything listed above from the app at any time. See [Delete your account](/delete-account) for the steps, or email us and we will do it for you.',
      },
      {
        heading: 'Children',
        body: '{brand} is for homeowners and is not directed at children under 13. We do not knowingly collect information from them.',
      },
      {
        heading: 'Changes',
        body: 'If we change this policy we will update the date above, and tell you in the app if the change is significant.',
      },
    ],
  },

  deleteAccount: {
    eyebrow: 'Account',
    title: 'Delete your',
    titleEm: 'account.',
    summary: 'You can delete your {brand} account and its data at any time.',
    sections: [
      {
        heading: 'In the app',
        body: '1. Open the {brand} app and sign in.\n2. Go to **Account**, then **Delete account**.\n3. Confirm. You are signed out and the account is gone.',
      },
      {
        heading: 'What gets deleted',
        body: "- Your profile: name, email and phone number\n- Your home details and access notes\n- Every request, its photos, and the crew's visit reports\n- Your login, which you also use on xtm-construction.com\n\nDeletion is immediate and can't be undone.",
      },
    ],
    calloutHeading: 'No longer have the app?',
    calloutBody: "Email us from the address on your account and we'll delete it for you, then confirm by email once it's done.",
    calloutCta: 'Email {email}',
    emailSubject: 'Delete my {brand} account',
    emailBody: 'Please delete my {brand} account.\n\nEmail on the account:\nName:',
  },
};

/* ------------------------------------------------------------------------ */
/* The admin's map of the copy                                              */
/* ------------------------------------------------------------------------ */
//
// One entry per section of the site, in page order. The XTM admin builds its
// editor from this (labels, hints, limits), and the validator checks published
// copy against it, so a new field is added here once and shows up in both.
//
//   field: { path, label, max, hint?, multiline?, optional?, kind? }
//   list:  { list, label, item, min, max, fields: [{ key, ...field }], blank }
//   kind:  'image' (a /path or https link, previewed) | 'rich' (legal text)
//
// `view` is where the section lives on fixitsanantonio.com; `note` points at the
// tab where related content is edited.

const f = (path, label, max, extra = {}) => ({ path, label, max, ...extra });

export const COPY_SCHEMA = {
  landing: [
    {
      id: 'header',
      label: 'Header',
      where: 'The bar across the top of every page.',
      view: '/',
      fields: [
        f('nav.label', 'Name beside the XTM logo', 24, { hint: 'Short. It sits right next to the logo.' }),
        f('hero.primaryCta', 'Main button', 28, { hint: 'Takes people to the checklist. Start with a verb.' }),
        f('nav.howLink', 'Link to How it works', 24),
        f('nav.coveredLink', "Link to What's covered", 24),
        f('nav.plansLink', 'Link to Plans', 24),
        f('nav.faqLink', 'Link to FAQ', 24),
        f('nav.callLabel', 'Call link in the phone menu', 40, { hint: '{phone} is the support phone.' }),
      ],
    },
    {
      id: 'hero',
      label: 'Top of the page',
      where: 'The first screen people see, over the photo.',
      view: '/',
      note: { text: "The checklist's heading, categories and messages are edited in the Checklist tab.", tab: 'checklist' },
      fields: [
        f('hero.eyebrow', 'Small line above the headline', 60, { optional: true }),
        f('hero.titleLine1', 'Headline', 40, { hint: 'Shown very large. Keep it to a few words.' }),
        f('hero.titleLine2', 'Headline, second line', 30, { hint: 'Shown in the accent blue.', optional: true }),
        f('hero.subtitle', 'Supporting sentence', 220, { multiline: true, hint: 'One or two sentences on what the plan is and why it helps.' }),
        f('heroMeta.priceValue', 'Figure 1', 16, { hint: '{price} is the lowest price of an open plan.' }),
        f('heroMeta.priceLabel', 'Figure 1 label', 30),
        f('heroMeta.categoriesLabel', 'Figure 2 label', 30, { hint: 'Shown under the number of checklist categories.' }),
        f('heroMeta.guaranteeValue', 'Figure 3', 16, { hint: '{days} is the guarantee length from Business info.' }),
        f('heroMeta.guaranteeLabel', 'Figure 3 label', 30),
        f('checklistCard.countLabel', 'Checklist: word after the count', 16, { hint: 'Reads as "2 checked".' }),
        f('checklistCard.cta', 'Checklist: button', 28, { hint: 'Takes people to the plans.' }),
        f('heroMeta.scrollLabel', 'Scroll hint', 16, { optional: true }),
      ],
    },
    {
      id: 'how',
      label: 'How it works',
      where: 'The statement that lights up as people scroll, and the three steps under it.',
      view: '/#how',
      fields: [
        f('how.eyebrow', 'Section label', 40),
        f('how.statement', 'Statement', 320, {
          multiline: true,
          hint: 'Lights up word by word as people scroll. Two or three short sentences read best.',
        }),
        {
          list: 'steps',
          label: 'Steps',
          item: 'Step',
          min: 1,
          max: 4,
          blank: { title: '', body: '' },
          fields: [
            { key: 'title', label: 'Step title', max: 60 },
            { key: 'body', label: 'Step description', max: 240, multiline: true },
          ],
        },
      ],
    },
    {
      id: 'covered',
      label: "What's covered",
      where: 'The cards that slide sideways, one per checklist category.',
      view: '/#covered',
      note: { text: 'The cards come from the categories and items in the Checklist tab.', tab: 'checklist' },
      fields: [
        f('covered.eyebrow', 'Section label', 40),
        f('covered.title', 'Heading', 40, { hint: '{categories} is how many categories there are.' }),
        f('covered.titleEm', 'Heading, accent part', 40, { optional: true, hint: 'Shown in the accent blue after the heading.' }),
        f('covered.cardCta', 'Card link', 28, { hint: 'On each card. Opens that category in the checklist.' }),
      ],
    },
    {
      id: 'plans',
      label: 'Plans',
      where: 'The plan cards and what every plan includes.',
      view: '/#plans',
      note: { text: 'Plan names, prices and features are edited in the Plans tab.', tab: 'plans' },
      fields: [
        f('plansSection.eyebrow', 'Section label', 40),
        f('plansSection.title', 'Heading', 40),
        f('plansSection.titleEm', 'Heading, accent part', 40, { optional: true }),
        f('plansSection.openBadge', 'Badge on an open plan', 20),
        f('plansSection.soonLabel', 'Shown instead of a price', 24, { hint: 'For plans that have no price yet.' }),
        f('plansSection.perMonth', 'After the price', 16),
        f('plansSection.visitsLine', 'Visits line', 60, { hint: '{count} is the plan\'s visits a year.' }),
        f('plansSection.chooseCta', 'Button on an open plan', 32, { hint: '{plan} is the plan name.' }),
        f('plansSection.closedLabel', 'Button on a closed plan', 24),
        f('plansSection.includedLabel', 'Label for what every plan includes', 40),
      ],
    },
    {
      id: 'crew',
      label: 'Crew photos',
      where: 'Recent XTM jobs, so people see who shows up.',
      view: '/#crew',
      fields: [
        f('crew.eyebrow', 'Section label', 40),
        f('crew.titleLine1', 'Heading', 40),
        f('crew.titleEm', 'Heading, second line', 40, { optional: true, hint: 'Shown in the accent blue.' }),
        f('crew.lead', 'Supporting sentence', 300, { multiline: true }),
        f('crew.linkLabel', 'Link to xtm-construction.com', 60),
        {
          list: 'crew.items',
          label: 'Photos',
          item: 'Photo',
          min: 1,
          max: 8,
          blank: { image: '', tag: '', title: '', alt: '' },
          fields: [
            {
              key: 'image',
              label: 'Photo',
              max: 400,
              kind: 'image',
              hint: 'A path like /crew/kitchen-floors.webp, or a full https:// link to a photo.',
            },
            { key: 'tag', label: 'Tag', max: 24, hint: 'One or two words, like Flooring.' },
            { key: 'title', label: 'Caption', max: 60 },
            { key: 'alt', label: 'Photo description', max: 160, hint: 'Read aloud to people using screen readers. Say what is in the photo.' },
          ],
        },
      ],
    },
    {
      id: 'faq',
      label: 'FAQ heading',
      where: 'The heading beside the questions.',
      view: '/#faq',
      note: { text: 'The questions and answers are edited in the FAQ tab.', tab: 'faq' },
      fields: [
        f('faqSection.eyebrow', 'Section label', 40),
        f('faqSection.title', 'Heading', 40),
        f('faqSection.titleEm', 'Heading, accent part', 40, { optional: true }),
        f('faqSection.lead', 'Line under the heading', 160),
      ],
    },
    {
      id: 'start',
      label: 'Get started',
      where: 'The last section: contact details and the card to start a plan.',
      view: '/#start',
      fields: [
        f('start.eyebrow', 'Section label', 40),
        f('closing.titleLine1', 'Headline', 40),
        f('closing.titleLine2', 'Headline, second line', 40, { optional: true, hint: 'Shown in the accent blue.' }),
        f('closing.body', 'Supporting sentence', 200, { multiline: true, hint: '{price} is the lowest open plan price.' }),
        f('start.phoneLabel', 'Phone label', 16),
        f('start.emailLabel', 'Email label', 16),
        f('start.operatorLabel', 'Operator label', 16),
        f('start.cardEyebrow', 'Card label', 32),
        f('start.cardTitle', 'Card heading', 60),
        f('start.cardBody', 'Card sentence', 200, { multiline: true }),
        f('start.priceRowLabel', 'Price row label', 32),
        f('start.priceRowValue', 'Price row', 32, { hint: '{price} is the lowest open plan price.' }),
        f('start.guaranteeRowLabel', 'Guarantee row label', 32),
        f('start.guaranteeRowValue', 'Guarantee row', 32, { hint: '{days} is the guarantee length.' }),
        f('start.areaRowLabel', 'Area row label', 32),
        f('start.area', 'Service area', 60),
        f('start.callCta', 'Call button', 40, { hint: '{phone} is the support phone.' }),
        f('start.emailCta', 'Email button', 24),
        f('start.appStoreCta', 'App Store button', 24),
        f('start.playStoreCta', 'Google Play button', 24),
        f('start.appSoon', 'Note before the app is out', 200, {
          multiline: true,
          hint: 'Shown until the store links are set in Business info.',
        }),
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      where: 'The bottom of every page.',
      view: '/',
      fields: [
        f('footer.blurb', 'About line', 240, { multiline: true }),
        f('footer.planHeading', 'Column 1 heading', 30, { hint: 'Its links reuse the header link names.' }),
        f('footer.contactHeading', 'Column 2 heading', 30),
        f('footer.area', 'Location under contact', 60),
        f('footer.xtmHeading', 'Column 3 heading', 30),
        f('footer.xtmSiteLink', 'Link to xtm-construction.com', 40),
        f('footer.xtmServicesLink', 'Link to XTM services', 40),
        f('footer.termsLink', 'Plan terms link', 30),
        f('footer.privacyLink', 'Privacy policy link', 30),
        f('footer.deleteLink', 'Delete account link', 30),
        f('footer.rights', 'Copyright line', 120, { hint: '{year} is the current year.' }),
        f('footer.badge', 'Licensing line', 80),
      ],
    },
    {
      id: 'notFound',
      label: 'Page not found',
      where: 'What people see on a broken or mistyped link.',
      view: '/404',
      fields: [
        f('notFound.eyebrow', 'Small label', 20),
        f('notFound.title', 'Heading', 60),
        f('notFound.titleEm', 'Heading, accent part', 60, { optional: true }),
        f('notFound.summary', 'Sentence', 200, { multiline: true }),
        f('notFound.callCta', 'Call button', 40, { hint: 'The other button reuses the header\'s main button.' }),
      ],
    },
    {
      id: 'seo',
      label: 'Search and sharing',
      where:
        'The titles and descriptions Google and link previews show. Changes reach search results after the next site build and once Google recrawls.',
      view: '/',
      fields: [
        f('seo.home.title', 'Home: title', 70, { hint: 'Under 60 characters shows in full on Google.' }),
        f('seo.home.description', 'Home: description', 170, { multiline: true, hint: 'Under 155 characters shows in full.' }),
        f('seo.terms.name', 'Plan terms: page name', 40, { hint: 'Used in breadcrumbs.' }),
        f('seo.terms.title', 'Plan terms: title', 70),
        f('seo.terms.description', 'Plan terms: description', 170, { multiline: true }),
        f('seo.privacy.name', 'Privacy: page name', 40),
        f('seo.privacy.title', 'Privacy: title', 70),
        f('seo.privacy.description', 'Privacy: description', 170, { multiline: true }),
        f('seo.deleteAccount.name', 'Delete account: page name', 40),
        f('seo.deleteAccount.title', 'Delete account: title', 70),
        f('seo.deleteAccount.description', 'Delete account: description', 170, { multiline: true }),
        f('seo.notFound.title', 'Page not found: title', 70),
      ],
    },
  ],

  legal: [
    {
      id: 'shared',
      label: 'On every legal page',
      where: 'The back link and the date label at the top of each page.',
      view: '/terms',
      fields: [
        f('backLabel', 'Back link', 30, { hint: 'Goes to the home page.' }),
        f('updatedLabel', 'Date label', 30, { hint: 'Shown before the date, as in "Last updated December 9, 2026".' }),
        f('plansLine', 'How {plans} lists each plan', 160, {
          hint: '{plan}, {planPrice} and {planBlurb} fill in for each open plan. **Bold** works here.',
        }),
      ],
    },
    ...[
      ['terms', 'Plan terms', '/terms', 'The terms people agree to when they start a plan.'],
      ['privacy', 'Privacy policy', '/privacy', 'What the app and the site collect. The App Store and Google Play link here.'],
    ].map(([id, label, view, where]) => ({
      id,
      label,
      where,
      view,
      fields: [
        f(`${id}.eyebrow`, 'Small label', 20),
        f(`${id}.title`, 'Heading', 40),
        f(`${id}.titleEm`, 'Heading, accent part', 40, { optional: true }),
        f(`${id}.summary`, 'Summary', 240, { multiline: true }),
        f(`${id}.updated`, 'Last updated date', 30, { hint: 'Change this whenever the wording changes.' }),
        legalSections(id),
      ],
    })),
    {
      id: 'deleteAccount',
      label: 'Delete account',
      where: 'How to delete an account. Google Play links here.',
      view: '/delete-account',
      fields: [
        f('deleteAccount.eyebrow', 'Small label', 20),
        f('deleteAccount.title', 'Heading', 40),
        f('deleteAccount.titleEm', 'Heading, accent part', 40, { optional: true }),
        f('deleteAccount.summary', 'Summary', 240, { multiline: true }),
        legalSections('deleteAccount'),
        f('deleteAccount.calloutHeading', 'Box heading', 80),
        f('deleteAccount.calloutBody', 'Box text', 400, { multiline: true }),
        f('deleteAccount.calloutCta', 'Box button', 40, { hint: '{email} is the support email.' }),
        f('deleteAccount.emailSubject', 'Email subject the button fills in', 80),
        f('deleteAccount.emailBody', 'Email text the button fills in', 400, { multiline: true }),
      ],
    },
  ],
};

function legalSections(id) {
  return {
    list: `${id}.sections`,
    label: 'Sections',
    item: 'Section',
    min: 1,
    max: 20,
    blank: { heading: '', body: '' },
    fields: [
      { key: 'heading', label: 'Section heading', max: 80 },
      { key: 'body', label: 'Section text', max: 4000, multiline: true, kind: 'rich' },
    ],
  };
}

/** Formatting the legal section text understands. Shown in the admin. */
export const RICH_TEXT_HELP = [
  'Leave a blank line between paragraphs.',
  'Start lines with "- " for a bulleted list, or "1. " for a numbered one.',
  '**Two stars** around words makes them bold.',
  '[Link text](/privacy) makes a link. Use a page path, a full https:// link, or mailto:.',
  'Put {plans} on its own line to list the open plans with their prices.',
];
