import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary if environment variables are present
const isConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

import { ApiError } from '../../utils/apiError.js';

/**
 * Upload image buffer to Cloudinary
 * @param {Buffer} fileBuffer
 * @param {String} folder
 * @returns {Promise<String>} Secure HTTPS image URL
 */
export const uploadImageToCloudinary = (fileBuffer, folder = 'civicfix/complaints') => {
  return new Promise((resolve, reject) => {
    // Check if Cloudinary configuration is active dynamically from process.env
    const isConfiguredNow = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    );

    if (!isConfiguredNow) {
      if (process.env.NODE_ENV === 'production') {
        return reject(
          new ApiError(503, 'Image storage is currently unavailable. Please try again later.')
        );
      }
      // Development fallback only
      const base64 = fileBuffer.toString('base64');
      const dataUri = `data:image/jpeg;base64,${base64}`;
      return resolve(dataUri);
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
        transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto' }]
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary Upload Error:', error);
          return reject(error);
        }
        resolve(result.secure_url);
      }
    );

    uploadStream.end(fileBuffer);
  });
};

/**
 * Delete asset from Cloudinary by public ID if needed
 * @param {String} publicId
 */
export const deleteImageFromCloudinary = async (publicId) => {
  if (!isConfigured || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary Delete Error:', err.message);
  }
};
