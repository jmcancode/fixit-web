// Editable content for fixitsanantonio.com and the app: checklist, plans and
// prices, FAQ, landing copy, support phone, legal links, feature flags.
//
// The doc fixitContent/{key} is merged field by field, at every depth, over the shipped default
// in src/content/defaults.js. Editing a doc in the Firebase console changes the
// site and the app within the cache window (env.contentCacheMs), no deploy, and
// a missing or unreadable doc falls back to the default instead of blanking a
// screen. `npm run seed` copies the defaults in so there is something to edit.

import env from '../config/env.js';
import { db, FieldValue } from '../config/firebase.js';
import { getStripe, stripeConfig, stripeEnabled } from '../config/stripe.js';
import { COLLECTIONS } from '../utils/constants.js';
import { validateContent } from '../validators/content.js';
import auditService from './audit.service.js';
import repos from '../repositories/index.js';
import ApiError from '../utils/ApiError.js';
import { CONTENT_DEFAULTS } from '../content/defaults.js';
import { deepMerge } from '../utils/merge.js';

export const CONTENT_KEYS = Object.keys(CONTENT_DEFAULTS);

async function namesFor(uids) {
  const unique = [...new Set(uids.filter(Boolean))];
  if (!unique.length) return new Map();
  const snaps = await db.getAll(...unique.map((u) => db.collection(COLLECTIONS.USERS).doc(u)));
  return new Map(
    snaps.filter((s) => s.exists).map((s) => {
      const u = s.data();
      return [s.id, u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || null];
    }),
  );
}

const cache = new Map();

// Firestore retries an unreachable backend for most of a minute. Content has a
// safe default, so stop waiting after a few seconds and serve that instead.
const READ_TIMEOUT_MS = 4000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function readKey(key) {
  const fallback = CONTENT_DEFAULTS[key];
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < env.contentCacheMs) return hit.value;

  let value = fallback;
  try {
    const doc = await withTimeout(repos.content.findById(key), READ_TIMEOUT_MS);
    if (doc) {
      // eslint-disable-next-line no-unused-vars
      const { id, createdAt, updatedAt, updatedBy, ...saved } = doc;
      value = deepMerge(fallback, saved);
    }
  } catch (err) {
    console.error(`fixitContent/${key} read failed, serving defaults`, err.message);
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}

export const contentService = {
  async get(key) {
    if (!CONTENT_DEFAULTS[key]) throw ApiError.notFound(`Unknown content key: ${key}`);
    return readKey(key);
  },

  async all() {
    const entries = await Promise.all(CONTENT_KEYS.map(async (k) => [k, await readKey(k)]));
    return Object.fromEntries(entries);
  },

  // Requests can only name things on the live checklist.
  async findChecklistItem(categoryId, itemId) {
    const checklist = await readKey('checklist');
    const category = checklist.categories?.find((c) => c.id === categoryId);
    const item = category?.items?.find((i) => i.id === itemId);
    return category && item ? { category, item } : null;
  },

  clearCache() {
    cache.clear();
  },

  /**
   * Publish owner-edited content (admin console). The whole key is replaced
   * after a shape check; the previous version is kept in
   * fixitContent/{key}/history so a bad edit can be rolled back.
   */
  async publish(key, value, actorUid) {
    if (!CONTENT_DEFAULTS[key]) throw ApiError.notFound(`Unknown content key: ${key}`);
    const errors = validateContent(key, value);
    if (Object.keys(errors).length) throw ApiError.badRequest('Some fields need fixing', errors);
    if (key === 'plans') await assertPlansBillable(value);

    const ref = db.collection(COLLECTIONS.CONTENT).doc(key);
    const before = await ref.get();
    const batch = db.batch();
    if (before.exists) {
      batch.set(ref.collection('history').doc(), {
        value: before.data(),
        replacedBy: actorUid,
        replacedAt: FieldValue.serverTimestamp(),
      });
    }
    batch.set(ref, { ...value, updatedAt: FieldValue.serverTimestamp(), updatedBy: actorUid });
    await batch.commit();
    cache.delete(key);
    await auditService.log(actorUid, 'content.publish', `fixitContent/${key}`);
    return this.get(key);
  },

  /** When each key was last published and by whom (null = shipped defaults). */
  async meta() {
    const snaps = await db.getAll(...CONTENT_KEYS.map((k) => db.collection(COLLECTIONS.CONTENT).doc(k)));
    const uids = snaps.filter((s) => s.exists && s.data().updatedBy).map((s) => s.data().updatedBy);
    const names = await namesFor(uids);
    return Object.fromEntries(
      snaps.map((s, i) => [
        CONTENT_KEYS[i],
        s.exists
          ? { saved: true, updatedAt: s.data().updatedAt?.toDate?.().toISOString() ?? null, updatedBy: names.get(s.data().updatedBy) || null }
          : { saved: false, updatedAt: null, updatedBy: null },
      ]),
    );
  },

  async history(key, limit = 20) {
    if (!CONTENT_DEFAULTS[key]) throw ApiError.notFound(`Unknown content key: ${key}`);
    const snap = await db
      .collection(COLLECTIONS.CONTENT)
      .doc(key)
      .collection('history')
      .orderBy('replacedAt', 'desc')
      .limit(limit)
      .get();
    const names = await namesFor(snap.docs.map((d) => d.data().replacedBy));
    return snap.docs.map((d) => ({
      id: d.id,
      replacedBy: d.data().replacedBy,
      replacedByName: names.get(d.data().replacedBy) || null,
      replacedAt: d.data().replacedAt?.toDate?.().toISOString() ?? null,
    }));
  },
};

// A plan can only open when Stripe can actually charge it, and the price the
// site shows must be the price Stripe charges.
async function assertPlansBillable(plans) {
  const open = plans.tiers.filter((t) => t.available);
  const unpriced = open.find((t) => t.id !== 'essential');
  if (unpriced) throw ApiError.conflict(`${unpriced.name} needs a Stripe price before it can open for sign-ups`);
  for (const tier of open) {
    if (!stripeEnabled || !stripeConfig.priceEssential) continue; // checked again at checkout
    const price = await getStripe().prices.retrieve(stripeConfig.priceEssential);
    const stripeMonthly = (price.unit_amount ?? 0) / 100;
    if (stripeMonthly !== tier.priceMonthly) {
      throw ApiError.conflict(
        `Stripe charges $${stripeMonthly} a month for Essential. Change the price in Stripe first, or show $${stripeMonthly} here.`,
      );
    }
  }
}

export default contentService;
