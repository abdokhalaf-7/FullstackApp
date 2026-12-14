import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/apiResponse.js';

let configured = false;

function ensureCloudinaryConfigured(): void {
  if (!env.isCloudinaryConfigured) {
    throw new AppError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'إعدادات Cloudinary غير مضافة بعد. أضف CLOUDINARY_CLOUD_NAME و CLOUDINARY_API_KEY و CLOUDINARY_API_SECRET في ملف server/.env أو استخدم رابط فيديو خارجي.',
    );
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
}

export interface CloudinaryUploadResult {
  assetId: string;
  publicId: string;
  url: string;
  thumbnailUrl: string | null;
  durationSeconds: number;
  bytes: number;
  format: string;
}

export async function uploadVideoBufferToCloudinary(
  buffer: Buffer,
  filename: string,
): Promise<CloudinaryUploadResult> {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'video',
        folder: 'cpp-learning/lessons',
        public_id: `${Date.now()}-${filename.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              502,
              'CLOUDINARY_UPLOAD_FAILED',
              error?.message ?? 'فشل رفع الفيديو إلى Cloudinary',
            ),
          );
          return;
        }

        const thumbnailUrl = cloudinary.url(result.public_id, {
          resource_type: 'video',
          format: 'jpg',
          transformation: [{ width: 640, crop: 'scale' }],
        });

        resolve({
          assetId: result.asset_id ?? result.public_id,
          publicId: result.public_id,
          url: result.secure_url,
          thumbnailUrl,
          durationSeconds: Math.round(Number(result.duration ?? 0)),
          bytes: result.bytes ?? buffer.length,
          format: result.format ?? 'mp4',
        });
      },
    );

    stream.end(buffer);
  });
}

export async function deleteVideoFromCloudinary(
  publicId: string,
): Promise<void> {
  if (!env.isCloudinaryConfigured || !publicId) return;
  ensureCloudinaryConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: 'video' });
}
