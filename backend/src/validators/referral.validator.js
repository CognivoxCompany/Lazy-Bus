const r = require('../utils/rules');

const dateOrNull = (label) => r.rule((v) => (v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? null : `${label} must be YYYY-MM-DD.`));

/** { type: 'flat'|'percent', value, maxAmount? } */
const reward = (label, { min = 0 } = {}) => r.rule((v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return `${label} must be an object.`;
  if (!['flat', 'percent'].includes(v.type)) return `${label}: type must be flat or percent.`;
  if (typeof v.value !== 'number' || !Number.isFinite(v.value) || v.value < min || v.value > 10000) return `${label}: value must be between ${min} and 10000.`;
  if (v.type === 'percent' && v.value > 100) return `${label}: percent cannot be more than 100.`;
  if (v.maxAmount !== undefined && (typeof v.maxAmount !== 'number' || v.maxAmount < 0 || v.maxAmount > 100000)) return `${label}: max amount must be between 0 and 100000.`;
  const extra = Object.keys(v).filter((k) => !['type', 'value', 'maxAmount'].includes(k));
  return extra.length ? `${label}: unknown field "${extra[0]}".` : null;
});

const programSchema = r.schema({
  enabled: r.bool('Refer & Earn on/off'),
  referrerReward: reward('Reward for the sharer'),
  friendReward: reward('Reward for the friend'),
  minTripAmount: r.number('Minimum first trip fare', 0, 100000),
  joinWindowDays: r.number('Days to use a code after sign-up', 1, 365, { integer: true }),
  maxRewardsPerReferrer: r.number('Max rewarded friends per customer', 0, 10000, { integer: true }),
  terms: r.optional(r.rule((v) => (typeof v === 'string' && v.length <= 2000 && !/[<>]/.test(v) ? null : 'Terms: up to 2000 characters, no < or >.'))),
}, { partial: true });

const codeRules = {
  code: r.text('Code', 20, { min: 4, pattern: /^[A-Za-z0-9]+$/, msg: 'Code: 4–20 letters or numbers, no spaces.' }),
  name: r.text('Name', 80, { min: 2 }),
  description: r.optional(r.text('Description', 300, { min: 0 })),
  friendReward: reward('Reward', { min: 1 }),
  usageLimit: r.optional(r.number('Usage limit', 0, 10000000, { integer: true })),
  validFrom: r.optional(dateOrNull('Valid from')),
  validTo: r.optional(dateOrNull('Valid to')),
  status: r.optional(r.oneOf('Status', ['active', 'inactive'])),
};

const cancelSchema = r.schema({ reason: r.text('Reason', 300, { min: 3 }) });

module.exports = { programSchema, code: { create: r.schema(codeRules), update: r.schema(codeRules, { partial: true }) }, cancelSchema };
