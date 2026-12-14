import mongoose, { Schema, type Document } from 'mongoose';

export interface IContactMessage extends Document {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: { type: String, default: '', trim: true, maxlength: 32 },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: {
      type: String,
      enum: ['new', 'reviewed'],
      default: 'new',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'contactMessages',
  },
);

export const ContactMessageModel = mongoose.model<IContactMessage>(
  'ContactMessage',
  contactMessageSchema,
);
