export const CLOUDINARY_CONFIG = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dwxq8ylbf',
  apiKey: import.meta.env.VITE_CLOUDINARY_API_KEY || '659111351774214',
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '',
};

export function getCloudinaryUrl(publicId, transforms = 'f_auto,q_auto') {
  if (!publicId) return '/logo.jpeg';
  if (publicId.startsWith('http') || publicId.startsWith('/') || publicId.startsWith('data:')) {
    return publicId;
  }
  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/${transforms}/${publicId}`;
}

/**
 * Uploads an image File to Cloudinary when an unsigned upload preset is configured;
 * otherwise returns a local Data URL preview so Admin UI works seamlessly in mock mode.
 */
export async function uploadImageToCloudinary(file, options = {}) {
  const cloudName = options.cloudName || CLOUDINARY_CONFIG.cloudName;
  const uploadPreset = options.uploadPreset || CLOUDINARY_CONFIG.uploadPreset;
  const folder = options.folder || 'lazybus/buses';

  if (cloudName && uploadPreset) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', folder);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw new Error('Cloudinary upload failed');
    }
    const data = await res.json();
    return { url: data.secure_url, publicId: data.public_id, source: 'cloudinary' };
  }

  // Fallback local preview when no unsigned preset is set yet
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  return { url: dataUrl, publicId: null, source: 'local-preview' };
}
