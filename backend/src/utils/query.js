const ApiError = require('./ApiError');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Reads ?page & ?limit safely (limit capped at 100). */
function pagination(q) {
  const page = Math.max(1, Math.min(10_000, parseInt(q.page, 10) || 1));
  const limit = Math.max(1, Math.min(100, parseInt(q.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

/** Case-insensitive "contains" search across fields; input length-limited and regex-escaped. */
function searchFilter(term, fields) {
  if (typeof term !== 'string' || !term.trim()) return {};
  const t = term.trim().slice(0, 60);
  const re = new RegExp(escapeRegex(t), 'i');
  return { $or: fields.map((f) => ({ [f]: re })) };
}

function enumFilter(value, allowed, label) {
  if (value === undefined || value === '' || value === 'all') return undefined;
  if (!allowed.includes(value)) throw ApiError.badRequest(`${label} filter must be one of: ${allowed.join(', ')}.`);
  return value;
}

function pageResult(items, total, { page, limit }) {
  return { items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

module.exports = { pagination, searchFilter, enumFilter, pageResult, escapeRegex };
