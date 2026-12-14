import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IMediaAsset extends Document {
  provider: 'cloudinary' | 'external';
  assetId: string;
  publicId: string | null;
  url: string;
  thumbnailUrl: string | null;
  title: string;
  durationSeconds: number;
  mimeType: string;
  bytes: number;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<IMediaAsset>(
  {
    provider: {
      type: String,
      enum: ['cloudinary', 'external'],
      required: true,
    },
    assetId: { type: String, required: true },
    publicId: { type: String, default: null },
    url: { type: String, required: true },
    thumbnailUrl: { type: String, default: null },
    title: { type: String, default: '' },
    durationSeconds: { type: Number, default: 0 },
    mimeType: { type: String, default: 'video/mp4' },
    bytes: { type: Number, default: 0 },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'mediaAssets',
  },
);

export const MediaAssetModel = mongoose.model<IMediaAsset>(
  'MediaAsset',
  mediaAssetSchema,
);
