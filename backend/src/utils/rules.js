const mongoose = require('mongoose');

/**
 * Field rules for the `validate` middleware. Each rule is { required, check(value) -> msg|null }.
 * `schema(rules)` builds a create-schema (required enforced); `schema(rules, { partial: true })`
 * builds an update-schema where every field is optional.
 */
const rule = (check, required = true) => ({ check, required });
const optional = (r) => ({ ...r, required: false });

function schema(rules, { partial = false } = {}) {
  const out = {};
  Object.entries(rules).forEach(([field, r]) => {
    out[field] = (v) => {
      if (v === undefined) return r.required && !partial ? `${r.label || field} is required.` : null;
      return r.check(v);
    };
  });
  return out;
}

const withLabel = (label, r) => Object.assign(r, { label });

const text = (label, max, { min = 1, pattern, msg } = {}) =>
  withLabel(label, rule((v) => {
    if (typeof v !== 'string') return `${label} must be text.`;
    const t = v.trim();
    if (t.length < min) return min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`;
    if (t.length > max) return `${label} must be ${max} characters or fewer.`;
    if (/[<>]/.test(t)) return `${label} cannot contain < or >.`;
    if (pattern && t && !pattern.test(t)) return msg || `${label} is invalid.`;
    return null;
  }));

const number = (label, min, max, { integer = false } = {}) =>
  withLabel(label, rule((v) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return `${label} must be a number.`;
    if (integer && !Number.isInteger(v)) return `${label} must be a whole number.`;
    if (v < min || v > max) return `${label} must be between ${min} and ${max}.`;
    return null;
  }));

const bool = (label) => withLabel(label, rule((v) => (typeof v === 'boolean' ? null : `${label} must be true or false.`)));

const oneOf = (label, values) =>
  withLabel(label, rule((v) => (values.includes(v) ? null : `${label} must be one of: ${values.join(', ')}.`)));

const objectId = (label) =>
  withLabel(label, rule((v) => (typeof v === 'string' && mongoose.isValidObjectId(v) && /^[a-f0-9]{24}$/i.test(v) ? null : `${label} is invalid.`)));

const isoDate = (label) =>
  withLabel(label, rule((v) => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${label} must be a date in YYYY-MM-DD format.`;
    const d = new Date(`${v}T00:00:00Z`);
    return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? `${label} is not a real date.` : null;
  }));

const time = (label) =>
  withLabel(label, rule((v) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : `${label} must be a time in HH:mm (24h) format.`)));

const list = (label, itemCheck, { min = 0, max = 50, unique = false } = {}) =>
  withLabel(label, rule((v) => {
    if (!Array.isArray(v)) return `${label} must be a list.`;
    if (v.length < min) return `${label} needs at least ${min} item(s).`;
    if (v.length > max) return `${label} can have at most ${max} items.`;
    for (let i = 0; i < v.length; i++) {
      const m = itemCheck(v[i], i);
      if (m) return `${label} #${i + 1}: ${m}`;
    }
    if (unique) {
      const keys = v.map((x) => (typeof x === 'string' ? x.trim().toLowerCase() : JSON.stringify(x)));
      if (new Set(keys).size !== keys.length) return `${label} contains duplicates.`;
    }
    return null;
  }));

/** Validates a plain object item against field rules (used inside list()). */
const objectOf = (rules) => (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'must be an object.';
  for (const [f, r] of Object.entries(rules)) {
    if (v[f] === undefined) { if (r.required) return `${r.label || f} is required.`; continue; }
    const m = r.check(v[f]);
    if (m) return m;
  }
  return null;
};

const PHONE_RE = /^\+?[0-9][0-9 -]{6,18}[0-9]$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = { rule, optional, schema, text, number, bool, oneOf, objectId, isoDate, time, list, objectOf, PHONE_RE, EMAIL_RE };
