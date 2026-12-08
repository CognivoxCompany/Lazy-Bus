const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { pagination, searchFilter, pageResult } = require('../utils/query');

/**
 * Small CRUD helper shared by operators / buses / routes / schedules.
 * Hooks let each resource add its own reference checks and delete guards.
 */
function makeCrud({ Model, label, searchFields = [], populate = [], sort = { createdAt: -1 }, filters = () => ({}), beforeWrite, afterWrite, beforeDelete, afterDelete, duplicateMessage, decorate, summary }) {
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
    if (beforeWrite) await beforeWrite(doc, { isNew: true, adminId });
    try { await doc.save(); } catch (e) { mapDup(e); }
    if (afterWrite) await afterWrite(doc, { isNew: true, adminId, before: null });
    return get(doc._id);
  }

  async function update(id, data, adminId) {
    if (!mongoose.isValidObjectId(id)) throw notFound();
    if (!Object.keys(data).length) throw ApiError.badRequest('Nothing to update.');
    const doc = await Model.findById(id);
    if (!doc) throw notFound();
    const before = doc.toObject();
    doc.set(data);
    if (beforeWrite) await beforeWrite(doc, { isNew: false, adminId });
    try { await doc.save(); } catch (e) { mapDup(e); }
    if (afterWrite) await afterWrite(doc, { isNew: false, adminId, before });
    return get(doc._id);
  }

  async function remove(id, adminId) {
    if (!mongoose.isValidObjectId(id)) throw notFound();
    const doc = await Model.findById(id);
    if (!doc) throw notFound();
    if (beforeDelete) await beforeDelete(doc, { adminId });
    await doc.deleteOne();
    if (afterDelete) await afterDelete(doc, { adminId });
    return doc;
  }

  return { list, get, create, update, remove };
}

module.exports = { makeCrud };
