import { v2 as cloudinary } from 'cloudinary';

const isCloudinaryConfigured = () => {
  return (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

export const uploadToCloudinary = async (fileBuffer, filename = 'civicfix-upload') => {
  if (!isCloudinaryConfigured()) {
    // Dev fallback: convert buffer to base64 data URI
    const base64Data = fileBuffer.toString('base64');
    const mimeType = 'image/jpeg';
    return {
      url: `data:${mimeType};base64,${base64Data}`,
      publicId: `dev_${Date.now()}_${filename}`
    };
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'civicfix_complaints', resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );
    uploadStream.end(fileBuffer);
  });
};
