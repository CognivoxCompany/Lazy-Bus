const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/ApiResponse');

/** Builds list/get/create/update/remove handlers for a CRUD service. */
function crudController(service, label) {
  return {
    list: asyncHandler(async (req, res) => sendSuccess(res, { message: `${label}s fetched`, data: await service.list(req.query) })),
    get: asyncHandler(async (req, res) => sendSuccess(res, { message: `${label} fetched`, data: { item: await service.get(req.params.id) } })),
    create: asyncHandler(async (req, res) => sendSuccess(res, { statusCode: 201, message: `${label} created`, data: { item: await service.create(req.body, req.user._id) } })),
    update: asyncHandler(async (req, res) => sendSuccess(res, { message: `${label} updated`, data: { item: await service.update(req.params.id, req.body, req.user._id) } })),
    remove: asyncHandler(async (req, res) => { await service.remove(req.params.id, req.user._id); sendSuccess(res, { message: `${label} deleted` }); }),
  };
}

const fleet = require('../../services/fleet.service');

const busMeta = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bus meta fetched', data: await fleet.busMeta() });
});
const uploadBusImage = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bus image updated', data: { item: await fleet.setBusImage(req.params.id, req.file) } });
});
const removeBusImage = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bus image removed', data: { item: await fleet.removeBusImage(req.params.id) } });
});

const listStops = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Stops fetched', data: await fleet.listStops(req.query) });
});

/** Schedule form: is this bus already on the road at that time on another schedule? */
const busCheck = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Bus check done', data: await fleet.busCheck(req.query) });
});

module.exports = { crudController, busMeta, uploadBusImage, removeBusImage, listStops, busCheck };
