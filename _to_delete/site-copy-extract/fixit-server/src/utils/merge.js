// Published content laid over the shipped defaults.
//
// Objects merge key by key at every depth, so a field added to the defaults
// after the owner last published still shows up (with its starting copy)
// instead of coming through blank. Lists and plain values are taken whole from
// what was published: a list the owner shortened stays short.

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function deepMerge(base, over) {
  if (over === undefined) return base;
  if (!isPlain(base) || !isPlain(over)) return over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = deepMerge(base[k], v);
  return out;
}

export default deepMerge;
