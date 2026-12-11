// Shape checks for owner-edited content (PUT /v1/admin/content/:key). The site
// and the app render these values directly, so a bad publish is refused here
// with a field-by-field explanation instead of breaking a screen.

import { COPY_SCHEMA } from '../content/copy.js';

const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

class Check {
  constructor() {
    this.errors = {};
  }
  fail(path, msg) {
    if (!this.errors[path]) this.errors[path] = msg;
    return false;
  }
  obj(v, path) {
    return v && typeof v === 'object' && !Array.isArray(v) ? true : this.fail(path, 'must be an object');
  }
  str(v, path, { max = 500, min = 1, optional = false } = {}) {
    if (optional && (v === undefined || v === null)) return true;
    if (typeof v !== 'string') return this.fail(path, 'must be text');
    const t = v.trim();
    if (t.length < min) return this.fail(path, 'is required');
    if (t.length > max) return this.fail(path, `must be ${max} characters or fewer`);
    return true;
  }
  int(v, path, min, max, { nullable = false } = {}) {
    if (nullable && v === null) return true;
    if (!Number.isInteger(v) || v < min || v > max) return this.fail(path, `must be a whole number from ${min} to ${max}`);
    return true;
  }
  num(v, path, min, max, { nullable = false } = {}) {
    if (nullable && v === null) return true;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
      return this.fail(path, `must be a number from ${min} to ${max}`);
    }
    return true;
  }
  bool(v, path) {
    return typeof v === 'boolean' ? true : this.fail(path, 'must be true or false');
  }
  arr(v, path, min, max) {
    if (!Array.isArray(v)) return this.fail(path, 'must be a list');
    if (v.length < min || v.length > max) return this.fail(path, `must have ${min} to ${max} entries`);
    return true;
  }
  url(v, path, { nullable = true } = {}) {
    if (nullable && (v === null || v === undefined || v === '')) return true;
    try {
      const u = new URL(v);
      return u.protocol === 'https:' ? true : this.fail(path, 'must start with https://');
    } catch {
      return this.fail(path, 'must be a full link (https://…)');
    }
  }
  slug(v, path) {
    return typeof v === 'string' && SLUG.test(v) ? true : this.fail(path, 'must be lowercase letters, numbers and dashes');
  }
  unique(list, path) {
    return new Set(list).size === list.length ? true : this.fail(path, 'ids must be unique');
  }
}

function validTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

/**
 * Copy is text all the way down. Every field the admin's map names must be
 * there, within its length, and filled in unless the map marks it optional.
 * Anything else stored alongside (older fields) only has to be short text.
 */
function copyRule(key) {
  return (v, c) => {
    if (!c.obj(v, key)) return;

    const walk = (node, path, depth) => {
      if (depth > 5) return c.fail(path, 'is nested too deeply');
      if (typeof node === 'string') return node.length <= 6000 || c.fail(path, 'is too long');
      if (Array.isArray(node)) {
        if (node.length > 30) return c.fail(path, 'must have 30 entries or fewer');
        return node.forEach((x, i) => walk(x, `${path}.${i}`, depth + 1));
      }
      if (node && typeof node === 'object') {
        return Object.entries(node).forEach(([k, x]) => walk(x, path ? `${path}.${k}` : k, depth + 1));
      }
      return c.fail(path, 'must be text');
    };
    walk(v, '', 0);

    const text = (value, path, { max, optional, kind }) => {
      if (optional && (value === undefined || value === null || value === '')) return true;
      if (!c.str(value, path, { max, min: optional ? 0 : 1 })) return false;
      if (kind === 'image' && !/^(\/[^\s]+|https:\/\/[^\s]+)$/.test(value.trim())) {
        return c.fail(path, 'must be a path like /crew/photo.webp or a full https:// link');
      }
      return true;
    };

    for (const section of COPY_SCHEMA[key]) {
      for (const entry of section.fields) {
        if (!entry.list) {
          text(getIn(v, entry.path), entry.path, entry);
          continue;
        }
        const list = getIn(v, entry.list);
        if (!c.arr(list, entry.list, entry.min, entry.max)) continue;
        list.forEach((item, i) => {
          const p = `${entry.list}.${i}`;
          if (!c.obj(item, p)) return;
          for (const field of entry.fields) text(item[field.key], `${p}.${field.key}`, field);
        });
      }
    }
  };
}

const RULES = {
  config(v, c) {
    if (!c.obj(v, 'config')) return;
    c.str(v.brandName, 'brandName', { max: 60 });
    c.str(v.operatedBy, 'operatedBy', { max: 80 });
    if (!/^\d+\.\d+\.\d+$/.test(v.minAppVersion || '')) c.fail('minAppVersion', 'must look like 1.0.0');
    c.int(v.guaranteeDays, 'guaranteeDays', 0, 3650);
    if (c.obj(v.support, 'support')) {
      c.str(v.support.phone, 'support.phone', { max: 40 });
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.support.email || '')) c.fail('support.email', 'must be an email address');
    }
    if (c.obj(v.links, 'links')) {
      for (const k of Object.keys(v.links)) c.url(v.links[k], `links.${k}`);
    }
    if (c.obj(v.features, 'features')) {
      for (const k of Object.keys(v.features)) c.bool(v.features[k], `features.${k}`);
    }
    if (v.announcement !== null && v.announcement !== undefined) {
      if (c.obj(v.announcement, 'announcement')) {
        c.str(v.announcement.text, 'announcement.text', { max: 240 });
        if (!['info', 'warning'].includes(v.announcement.tone || 'info')) c.fail('announcement.tone', 'must be info or warning');
        c.url(v.announcement.url, 'announcement.url');
      }
    }
    const s = v.scheduling;
    if (c.obj(s, 'scheduling')) {
      if (!validTimeZone(s.timezone)) c.fail('scheduling.timezone', 'must be a time zone like America/Chicago');
      if (c.arr(s.workDays, 'scheduling.workDays', 1, 7)) {
        s.workDays.forEach((d, i) => c.int(d, `scheduling.workDays.${i}`, 0, 6));
        c.unique(s.workDays, 'scheduling.workDays');
      }
      c.int(s.daysAhead, 'scheduling.daysAhead', 1, 60);
      if (c.arr(s.windows, 'scheduling.windows', 1, 8)) {
        s.windows.forEach((w, i) => {
          const p = `scheduling.windows.${i}`;
          if (!c.obj(w, p)) return;
          c.slug(w.id, `${p}.id`);
          c.str(w.label, `${p}.label`, { max: 40 });
          if (!HHMM.test(w.start || '')) c.fail(`${p}.start`, 'must be a time like 08:00');
          if (!HHMM.test(w.end || '')) c.fail(`${p}.end`, 'must be a time like 10:00');
          if (HHMM.test(w.start || '') && HHMM.test(w.end || '') && w.end <= w.start) c.fail(`${p}.end`, 'must be after the start');
        });
        c.unique(s.windows.map((w) => w?.id), 'scheduling.windows');
      }
    }
  },

  checklist(v, c) {
    if (!c.obj(v, 'checklist')) return;
    c.str(v.title, 'title', { max: 120 });
    c.str(v.subtitle, 'subtitle', { max: 240 });
    c.int(v.threshold, 'threshold', 1, 20);
    c.str(v.metMessage, 'metMessage', { max: 200 });
    if (c.str(v.notMetMessage, 'notMetMessage', { max: 200 }) && !v.notMetMessage.includes('{remaining}')) {
      c.fail('notMetMessage', 'must include {remaining} where the count goes');
    }
    if (!c.arr(v.categories, 'categories', 1, 12)) return;
    v.categories.forEach((cat, i) => {
      const p = `categories.${i}`;
      if (!c.obj(cat, p)) return;
      c.slug(cat.id, `${p}.id`);
      c.str(cat.name, `${p}.name`, { max: 60 });
      c.str(cat.icon, `${p}.icon`, { max: 40 });
      if (c.arr(cat.items, `${p}.items`, 1, 20)) {
        cat.items.forEach((it, j) => {
          if (!c.obj(it, `${p}.items.${j}`)) return;
          c.slug(it.id, `${p}.items.${j}.id`);
          c.str(it.label, `${p}.items.${j}.label`, { max: 120 });
        });
        c.unique(cat.items.map((it) => it?.id), `${p}.items`);
      }
    });
    c.unique(v.categories.map((cat) => cat?.id), 'categories');
  },

  plans(v, c) {
    if (!c.obj(v, 'plans')) return;
    if (v.currency !== 'usd') c.fail('currency', 'must be usd');
    c.str(v.disclaimer, 'disclaimer', { max: 500 });
    if (c.arr(v.includedInEvery, 'includedInEvery', 0, 10)) {
      v.includedInEvery.forEach((x, i) => c.str(x, `includedInEvery.${i}`, { max: 120 }));
    }
    if (!c.arr(v.tiers, 'tiers', 1, 5)) return;
    v.tiers.forEach((t, i) => {
      const p = `tiers.${i}`;
      if (!c.obj(t, p)) return;
      c.slug(t.id, `${p}.id`);
      c.str(t.name, `${p}.name`, { max: 40 });
      c.str(t.blurb, `${p}.blurb`, { max: 160 });
      c.num(t.priceMonthly, `${p}.priceMonthly`, 1, 10000, { nullable: true });
      c.int(t.visitsPerYear, `${p}.visitsPerYear`, 0, 365, { nullable: true });
      if (c.arr(t.features, `${p}.features`, 0, 12)) t.features.forEach((f, j) => c.str(f, `${p}.features.${j}`, { max: 120 }));
      c.bool(t.available, `${p}.available`);
      if (t.available === true && t.priceMonthly == null) c.fail(`${p}.priceMonthly`, 'needs a price before the plan can open');
    });
    c.unique(v.tiers.map((t) => t?.id), 'tiers');
  },

  faq(v, c) {
    if (!c.obj(v, 'faq')) return;
    if (!c.arr(v.items, 'items', 0, 30)) return;
    v.items.forEach((it, i) => {
      if (!c.obj(it, `items.${i}`)) return;
      c.str(it.q, `items.${i}.q`, { max: 200 });
      c.str(it.a, `items.${i}.a`, { max: 2000 });
    });
  },

  // Site copy and legal pages: checked against the map in content/copy.js.
  landing: copyRule('landing'),
  legal: copyRule('legal'),
};

/** @returns {Record<string,string>} field path → problem; empty when valid. */
export function validateContent(key, value) {
  const c = new Check();
  RULES[key]?.(value, c);
  return c.errors;
}

export default validateContent;
