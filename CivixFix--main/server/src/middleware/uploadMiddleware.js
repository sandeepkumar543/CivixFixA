import multer from 'multer';
import { ApiError } from '../utils/apiError.js';

const maxSizeBytes = (parseInt(process.env.MAX_IMAGE_SIZE_MB, 10) || 5) * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `Invalid file type (${file.mimetype}). Only JPG, PNG, and WEBP images are allowed.`
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  limits: { fileSize: maxSizeBytes },
  fileFilter
});

export const validateImageMagicBytes = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isWebp;
};

export const singleImageUpload = (fieldName = 'image') => {
  const multerSingle = upload.single(fieldName);

  return (req, res, next) => {
    multerSingle(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(
            new ApiError(
              400,
              `File size exceeds maximum limit of ${process.env.MAX_IMAGE_SIZE_MB || 5}MB.`
            )
          );
        }
        return next(new ApiError(400, `Upload Error: ${err.message}`));
      } else if (err) {
        return next(err);
      }

      if (req.file && req.file.buffer) {
        if (!validateImageMagicBytes(req.file.buffer)) {
          return next(
            new ApiError(400, 'Invalid image file header. Signature does not match supported image format.')
          );
        }
      }

      next();
    });
  };
};
