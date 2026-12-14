import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface SocialLinksData {
  github?: string;
  youtube?: string;
  linkedin?: string;
}

export interface ISiteSettings extends Document {
  key: string;
  contactPhone: string;
  whatsappNumber: string;
  contactEmail: string;
  whatsappDefaultMessage: string;
  socialLinks: SocialLinksData;
  updatedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
      index: true,
    },
    contactPhone: { type: String, default: '', trim: true, maxlength: 32 },
    whatsappNumber: { type: String, default: '', trim: true, maxlength: 32 },
    contactEmail: { type: String, default: '', trim: true, maxlength: 160 },
    whatsappDefaultMessage: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
    socialLinks: {
      type: Schema.Types.Mixed,
      default: {},
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'siteSettings',
  },
);

export const SiteSettingsModel = mongoose.model<ISiteSettings>(
  'SiteSettings',
  siteSettingsSchema,
);
