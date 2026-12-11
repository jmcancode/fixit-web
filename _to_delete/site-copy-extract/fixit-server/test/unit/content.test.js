// The starting copy, the admin's map of it and the validator have to agree, or
// the console shows a field the site never reads, or refuses its own defaults.
//
//   npm test

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CONTENT_DEFAULTS } from '../../src/content/defaults.js';
import { COPY_SCHEMA } from '../../src/content/copy.js';
import { validateContent } from '../../src/validators/content.js';
import { deepMerge } from '../../src/utils/merge.js';

const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const clone = (v) => structuredClone(v);

test('every shipped default passes its own validator', () => {
  for (const [key, value] of Object.entries(CONTENT_DEFAULTS)) {
    assert.deepEqual(validateContent(key, value), {}, `${key} defaults should validate`);
  }
});

test('every field in the copy map has starting copy within its limit', () => {
  for (const [key, sections] of Object.entries(COPY_SCHEMA)) {
    const defaults = CONTENT_DEFAULTS[key];
    const ids = new Set();
    for (const section of sections) {
      assert.ok(!ids.has(section.id), `${key}: section id ${section.id} is repeated`);
      ids.add(section.id);
      for (const entry of section.fields) {
        if (entry.list) {
          const list = getIn(defaults, entry.list);
          assert.ok(Array.isArray(list), `${key}.${entry.list} should be a list`);
          for (const item of list) {
            for (const field of entry.fields) {
              assert.equal(typeof item[field.key], 'string', `${key}.${entry.list}[].${field.key}`);
              assert.ok(item[field.key].length <= field.max, `${key}.${entry.list}[].${field.key} is over ${field.max}`);
            }
          }
          continue;
        }
        const value = getIn(defaults, entry.path);
        assert.equal(typeof value, 'string', `${key}.${entry.path} should have starting copy`);
        assert.ok(value.length <= entry.max, `${key}.${entry.path} is over ${entry.max} characters`);
      }
    }
  }
});

test('copy can be emptied only where the map allows it', () => {
  const landing = clone(CONTENT_DEFAULTS.landing);
  landing.hero.titleLine1 = '  ';
  landing.hero.titleLine2 = '';
  const errors = validateContent('landing', landing);
  assert.equal(errors['hero.titleLine1'], 'is required');
  assert.equal(errors['hero.titleLine2'], undefined);
});

test('copy over its limit, a bad photo path and an empty list are refused', () => {
  const landing = clone(CONTENT_DEFAULTS.landing);
  landing.nav.label = 'x'.repeat(25);
  landing.crew.items[0].image = 'kitchen.jpg';
  landing.steps = [];
  const errors = validateContent('landing', landing);
  assert.match(errors['nav.label'], /24 characters/);
  assert.match(errors['crew.items.0.image'], /https/);
  assert.match(errors.steps, /1 to 4/);
});

test('legal sections are checked item by item', () => {
  const legal = clone(CONTENT_DEFAULTS.legal);
  legal.privacy.sections[1].body = '';
  assert.equal(validateContent('legal', legal)['privacy.sections.1.body'], 'is required');
});

test('published copy is laid over the defaults at every depth', () => {
  const saved = { hero: { titleLine1: 'Owner wrote this' }, steps: [{ title: 'Only one', body: 'step' }], nav: null };
  const merged = deepMerge(CONTENT_DEFAULTS.landing, saved);
  assert.equal(merged.hero.titleLine1, 'Owner wrote this');
  assert.equal(merged.hero.primaryCta, CONTENT_DEFAULTS.landing.hero.primaryCta, 'new field keeps its default');
  assert.equal(merged.steps.length, 1, 'a saved list stays whole');
  assert.equal(merged.nav, null, 'a saved null is kept');
  assert.equal(merged.seo.home.title, CONTENT_DEFAULTS.landing.seo.home.title);
});
