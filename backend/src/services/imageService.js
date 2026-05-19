import { cloudinary } from '../config/cloudinary.js';
import { logger } from '../utils/logger.js';

export const imageService = {
  async uploadBuffer(buffer, folder = 'products') {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `sneakers/${folder}`,
          resource_type: 'image',
          transformation: [
            { quality: 'auto:best', fetch_format: 'auto' },
            { width: 1200, height: 1200, crop: 'limit' },
          ],
        },
        (error, result) => {
          if (error) {
            logger.error('Cloudinary upload error:', error);
            reject(error);
          } else {
            resolve({ url: result.secure_url, publicId: result.public_id });
          }
        },
      );
      uploadStream.end(buffer);
    });
  },

  async uploadMany(files, folder = 'products') {
    return Promise.all(files.map((f) => imageService.uploadBuffer(f.buffer, folder)));
  },

  async delete(publicId) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (err) {
      logger.error('Cloudinary delete error:', err);
    }
  },

  async deleteMany(publicIds) {
    return Promise.all(publicIds.map((id) => imageService.delete(id)));
  },

  getOptimizedUrl(publicId, options = {}) {
    return cloudinary.url(publicId, {
      quality: 'auto',
      fetch_format: 'auto',
      ...options,
    });
  },
};
