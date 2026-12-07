/**
 * Cloudinary SDK configuration & upload helpers.
 * Credentials are read strictly from environment variables (backend/.env).
 */

function getCloudinaryConfig() {
  return {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  };
}

function configureCloudinary(cloudinaryInstance) {
  const cfg = getCloudinaryConfig();
  if (!cfg.cloud_name || !cfg.api_key || !cfg.api_secret) {
    throw new Error('Missing Cloudinary credentials in environment variables.');
  }
  cloudinaryInstance.config(cfg);
  return cloudinaryInstance;
}

async function uploadToCloudinary(cloudinaryInstance, filePath, folder = 'lazybus') {
  configureCloudinary(cloudinaryInstance);
  return cloudinaryInstance.uploader.upload(filePath, {
    folder,
    resource_type: 'image',
  });
}

async function deleteFromCloudinary(cloudinaryInstance, publicId) {
  configureCloudinary(cloudinaryInstance);
  return cloudinaryInstance.uploader.destroy(publicId);
}

module.exports = {
  getCloudinaryConfig,
  configureCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
};
