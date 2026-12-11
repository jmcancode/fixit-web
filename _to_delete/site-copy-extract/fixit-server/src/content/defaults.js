// Shipped defaults for every piece of editable content.
//
// The API serves the Firestore document fixitContent/{key} merged over these,
// field by field. Editing a doc in the Firebase console changes the website and
// the app within about a minute, no deploy, and a missing or broken doc falls
// back to what is here instead of blanking a screen.
//
// `npm run seed` copies these into Firestore once so there is something to edit.
// Values in [brackets] or set to null are still waiting on the owner.

import { LANDING_DEFAULTS, LEGAL_DEFAULTS } from './copy.js';

export const CONTENT_DEFAULTS = {
  config: {
    brandName: "Fix It San Antonio",
    operatedBy: "XTM Construction",
    minAppVersion: "1.0.0",
    guaranteeDays: 90,
    support: {
      phone: "210-485-9831",
      email: "xtmcon@gmail.com",
    },
    links: {
      site: "https://fixitsanantonio.com",
      terms: "https://fixitsanantonio.com/terms",
      privacy: "https://fixitsanantonio.com/privacy",
      deleteAccount: "https://fixitsanantonio.com/delete-account",
      xtm: "https://xtm-construction.com",
      // Store listings. Leave null until the app is live; the site shows the
      // download buttons once these are set.
      appStore: null,
      playStore: null,
    },
    features: {
      crewMode: true,
      barcodeScan: false,
      reopenUnderGuarantee: true,
    },
    // { text, tone: "info" | "warning", url? } shows a banner on web and app.
    announcement: null,
    // Visit booking. Windows are wall-clock times in `timezone`; the admin
    // console and the app offer them for each work day up to `daysAhead` out.
    // The owner sets these in Plans + content > Scheduling.
    scheduling: {
      timezone: "America/Chicago",
      workDays: [1, 2, 3, 4, 5],
      daysAhead: 14,
      windows: [
        { id: "w0800", label: "8 to 10 AM", start: "08:00", end: "10:00" },
        { id: "w1000", label: "10 AM to 12", start: "10:00", end: "12:00" },
        { id: "w1300", label: "1 to 3 PM", start: "13:00", end: "15:00" },
        { id: "w1500", label: "3 to 5 PM", start: "15:00", end: "17:00" },
      ],
    },
  },

  checklist: {
    title: "What needs fixing at home?",
    subtitle: "Check everything that applies to your home.",
    threshold: 3,
    metMessage: "One plan covers all of it.",
    // {remaining} is replaced with how many more checks are needed.
    notMetMessage: "Check {remaining} more and a plan makes sense.",
    categories: [
      {
        id: "plumbing",
        name: "Plumbing",
        icon: "drop",
        items: [
          { id: "leaky-faucet", label: "Dripping or leaky faucet" },
          { id: "slow-drain", label: "Slow or clogged drain" },
          { id: "running-toilet", label: "Toilet that keeps running" },
          { id: "disposal-jammed", label: "Garbage disposal jammed" },
        ],
      },
      {
        id: "walls",
        name: "Walls and paint",
        icon: "roller",
        items: [
          { id: "nail-holes", label: "Nail holes or small dents" },
          { id: "cracks", label: "Cracks or nail pops" },
          { id: "scuffs", label: "Scuffs that need a paint touch-up" },
        ],
      },
      {
        id: "electrical",
        name: "Electrical",
        icon: "bolt",
        items: [
          { id: "ceiling-fan", label: "Ceiling fan broken or damaged" },
          { id: "light-switch", label: "Light switch not working" },
          { id: "outlet", label: "Outlet not working" },
          { id: "light-fixture", label: "Light fixture flickering or broken" },
        ],
      },
      {
        id: "outside",
        name: "Outside",
        icon: "house",
        items: [
          { id: "gutters-clogged", label: "Gutters clogged with leaves" },
          { id: "gutter-sagging", label: "Loose or sagging gutter" },
          { id: "dryer-vent", label: "Dryer vent not cleaned lately" },
        ],
      },
      {
        id: "doors",
        name: "Doors and windows",
        icon: "door",
        items: [
          { id: "door-sticks", label: "Door that sticks or won't latch" },
          { id: "lock-hinge", label: "Broken lock or hinge" },
          { id: "window-stuck", label: "Window won't open or close" },
          { id: "screen-seal", label: "Torn screen or drafty seal" },
        ],
      },
    ],
  },

  plans: {
    currency: "usd",
    disclaimer:
      "Plan terms, visit limits and exclusions apply. Not insurance or a home warranty.",
    includedInEvery: [
      "One call. We show up.",
      "One flat monthly price",
      "Licensed where required and insured",
      "90-day workmanship guarantee",
    ],
    // priceMonthly null = price not set yet; web and app show "Coming soon".
    tiers: [
      {
        id: "essential",
        name: "Essential",
        blurb: "For a short list of small fixes.",
        priceMonthly: 75,
        visitsPerYear: null,
        features: ["All five categories covered", "90-day workmanship guarantee"],
        available: true,
      },
      {
        id: "plus",
        name: "Plus",
        blurb: "For homes that always have something.",
        priceMonthly: null,
        visitsPerYear: null,
        features: ["Everything in Essential"],
        available: false,
      },
      {
        id: "premier",
        name: "Premier",
        blurb: "For the whole house, all year.",
        priceMonthly: null,
        visitsPerYear: null,
        features: ["Everything in Plus"],
        available: false,
      },
    ],
  },

  // Answers can use the same {tokens} as the site copy (see copy.js).
  faq: {
    items: [
      {
        q: "Is this insurance or a home warranty?",
        a: "No. It's a maintenance plan for the small repairs every home collects. Plan terms, visit limits and exclusions apply.",
      },
      {
        q: "What counts as the small stuff?",
        a: "Everything on the checklist: drips and clogs, wall and paint touch-ups, fans, switches and outlets, gutters and dryer vents, and doors and windows that stick.",
      },
      {
        q: "Who does the work?",
        a: "An insured XTM Construction crew, licensed where the work requires it. The same crew that builds and remodels homes across San Antonio.",
      },
      {
        q: "How many visits do I get?",
        a: "It depends on your plan. Call {phone} and we'll walk you through the limits before you sign up.",
      },
      {
        q: "What if a fix doesn't hold?",
        a: "If something we fixed fails within {days} days because of our work, we come back and fix it again at no charge.",
      },
      {
        q: "Can I cancel?",
        a: "Yes. Call {phone} or email {email} and we'll take care of it. The plan terms have the details.",
      },
    ],
  },

  // Every word on fixitsanantonio.com, by section, and the legal pages. The
  // copy and the admin's map of it live in copy.js.
  landing: LANDING_DEFAULTS,
  legal: LEGAL_DEFAULTS,
};
