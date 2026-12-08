const r = require('../utils/rules');
const C = require('../utils/constants');

const idOrNull = (label) => r.rule((v) => (v === null || (typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v)) ? null : `${label} is invalid.`));
const dateOrNull = (label) => r.rule((v) => (v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? null : `${label} must be YYYY-MM-DD.`));

const ruleRules = {
  name: r.text('Rule name', 80, { min: 2 }),
  category: r.optional(r.oneOf('Category', C.FARE_RULE_CATEGORIES)),
  route: r.optional(idOrNull('Route')),
  operator: r.optional(idOrNull('Operator')),
  busTypes: r.optional(r.list('Bus types', (v) => (C.BUS_TYPES.includes(v) ? null : `unknown bus type "${v}".`), { max: C.BUS_TYPES.length, unique: true })),
  days: r.optional(r.list('Days', (v) => (Number.isInteger(v) && v >= 0 && v <= 6 ? null : 'days must be 0 (Sun) to 6 (Sat).'), { max: 7, unique: true })),
  dateFrom: r.optional(dateOrNull('From date')),
  dateTo: r.optional(dateOrNull('To date')),
  adjustType: r.oneOf('Change type', ['percent', 'flat']),
  adjustValue: r.number('Change', -10000, 10000),
  priority: r.optional(r.number('Priority', 0, 100, { integer: true })),
  status: r.optional(r.oneOf('Status', ['active', 'inactive'])),
  notes: r.optional(r.text('Notes', 300, { min: 0 })),
};

const tier = r.objectOf({
  occupancy: r.number('Occupancy %', 1, 100, { integer: true }),
  percent: r.number('Surge %', 0, 100),
});

module.exports = {
  fareRule: { create: r.schema(ruleRules), update: r.schema(ruleRules, { partial: true }) },
  bulkAdjustSchema: r.schema({
    route: r.optional(r.objectId('Route')),
    operator: r.optional(r.objectId('Operator')),
    percent: r.number('Percent change', -50, 100),
    dryRun: r.optional(r.bool('Dry run')),
  }),
  dynamicSchema: r.schema({
    enabled: r.optional(r.bool('Enabled')),
    tiers: r.optional(r.list('Tiers', tier, { max: 5 })),
  }),
};
