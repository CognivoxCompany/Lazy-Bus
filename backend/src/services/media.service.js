const cloudinary = require('cloudinary').v2;
const ApiError = require('../utils/ApiError');
const { configureCloudinary } = require('../config/cloudinary');

/** Streams an in-memory image to Cloudinary. Cloudinary itself rejects non-images. */
async function uploadImage(buffer, { folder, publicId, transformation }) {
  configureCloudinary(cloudinary);
  try {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, public_id: publicId, resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], transformation, overwrite: false },
        (err, result) => (err ? reject(err) : resolve(result))
      );
      stream.end(buffer);
    });
  } catch (e) {
    if (e && e.http_code && e.http_code < 500) throw ApiError.badRequest('Invalid image file. Use JPG, PNG or WEBP.');
    console.error('[media] Cloudinary upload failed:', e && (e.message || e.name));
    throw new ApiError(502, 'Image upload failed. Please try again.', 'UPLOAD_FAILED');
  }
}

/** Best-effort delete; a failed cleanup never fails the user's request. */
async function destroyImage(publicId) {
  if (!publicId) return;
  try {
    configureCloudinary(cloudinary);
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (e) {
    console.error('[media] Image cleanup failed:', e.name);
  }
}

module.exports = { uploadImage, destroyImage };
