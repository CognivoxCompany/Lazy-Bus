const multer = require('multer');
const ApiError = require('../utils/ApiError');

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

/** Single image kept in memory (never written to disk) and streamed to Cloudinary. */
const makeImageUpload = (field) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
  fileFilter(req, file, cb) {
    if (!IMAGE_TYPES.includes(file.mimetype)) return cb(ApiError.badRequest('Only JPG, PNG or WEBP images are allowed.'));
    return cb(null, true);
  },
}).single(field);

/** Wraps multer so its errors become clean 400 responses. */
const imageUpload = (field) => {
  const upload = makeImageUpload(field);
  return (req, res, next) => upload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof ApiError) return next(err);
    if (err.code === 'LIMIT_FILE_SIZE') return next(ApiError.badRequest('Image must be 2 MB or smaller.'));
    return next(ApiError.badRequest(`Invalid upload. Send one image in the "${field}" field.`));
  });
};

const uploadProfilePhoto = imageUpload('photo');

module.exports = { imageUpload, uploadProfilePhoto, MAX_PHOTO_BYTES };
