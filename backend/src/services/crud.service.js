const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, pageResult } = require('../utils/query');

/**
 * Small CRUD helper shared by operators / buses / routes / schedules.
 * Hooks let each resource add its own reference checks and delete guards.
 */
function makeCrud({ Model, label, searchFields = [], populate = [], sort = { createdAt: -1 }, filters = () => ({}), beforeWrite, beforeDelete, duplicateMessage, decorate, summary }) {
  const notFound = () => ApiError.notFound(`${label} not found.`);

  const mapDup = (e) => {
    if (e && e.code === 11000) throw ApiError.conflict(duplicateMessage || `${label} already exists.`);
    if (e instanceof mongoose.Error.ValidationError) {
      const details = Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k, v.message]));
      throw ApiError.badRequest('Validation failed', details);
    }
    throw e;
  };

  async function list(query) {
    const page = pagination(query);
    const filter = { ...searchFilter(query.search, searchFields), ...(await filters(query)) };
    const [items, total, sum] = await Promise.all([
      Model.find(filter).sort(sort).skip(page.skip).limit(page.limit).populate(populate).lean(),
      Model.countDocuments(filter),
      summary ? summary() : undefined,
    ]);
    const result = pageResult(decorate ? await decorate(items) : items, total, page);
    if (sum) result.summary = sum;
    return result;
  }

  async function get(id) {
    if (!mongoose.isValidObjectId(id)) throw notFound();
    const doc = await Model.findById(id).populate(populate).lean();
    if (!doc) throw notFound();
    return decorate ? (await decorate([doc]))[0] : doc;
  }

  async function create(data, adminId) {
    const doc = new Model({ ...data, createdBy: adminId });
    if (beforeWrite) await beforeWrite(doc, { isNew: true });
    try { await doc.save(); } catch (e) { mapDup(e); }
    return get(doc._id);
  }

  async function update(id, data) {
    if (!mongoose.isValidObjectId(id)) throw notFound();
    if (!Object.keys(data).length) throw ApiError.badRequest('Nothing to update.');
    const doc = await Model.findById(id);
    if (!doc) throw notFound();
    doc.set(data);
    if (beforeWrite) await beforeWrite(doc, { isNew: false });
    try { await doc.save(); } catch (e) { mapDup(e); }
    return get(doc._id);
  }

  async function remove(id) {
    if (!mongoose.isValidObjectId(id)) throw notFound();
    const doc = await Model.findById(id);
    if (!doc) throw notFound();
    if (beforeDelete) await beforeDelete(doc);
    await doc.deleteOne();
    return doc;
  }

  return { list, get, create, update, remove };
}

module.exports = { makeCrud };
