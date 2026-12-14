import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { ContactMessageModel } from '../../models/ContactMessage.js';
import { SiteSettingsModel } from '../../models/SiteSettings.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { buildWhatsAppUrl, normalizePhoneNumber } from '../../utils/phone.js';

export const settingsRouter = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'تم إرسال عدة رسائل خلال وقت قصير. يرجى الانتظار قليلاً.',
    },
  },
});

const contactSubmitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'الاسم يجب أن يكون حرفين على الأقل')
    .max(120),
  email: z.string().trim().email('صيغة البريد الإلكتروني غير صحيحة').max(160),
  phone: z
    .string()
    .trim()
    .max(32)
    .optional()
    .transform((val, ctx) => {
      if (!val) return '';
      try {
        return normalizePhoneNumber(val);
      } catch (err) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: err instanceof Error ? err.message : 'رقم الهاتف غير صالح',
        });
        return z.NEVER;
      }
    }),
  subject: z
    .string()
    .trim()
    .min(2, 'الموضوع يجب أن يكون حرفين على الأقل')
    .max(160),
  message: z
    .string()
    .trim()
    .min(10, 'الرسالة يجب أن لا تقل عن 10 أحرف')
    .max(3000),
});

settingsRouter.get('/settings/public', async (_req, res, next) => {
  try {
    const doc = await SiteSettingsModel.findOne({ key: 'default' }).lean();
    const contactPhone = doc?.contactPhone ?? '';
    const whatsappNumber = doc?.whatsappNumber ?? '';
    const contactEmail = doc?.contactEmail ?? '';
    const whatsappDefaultMessage = doc?.whatsappDefaultMessage ?? '';
    const whatsappUrl = buildWhatsAppUrl(
      whatsappNumber,
      whatsappDefaultMessage,
    );

    sendSuccess(res, {
      settings: {
        brandName: 'TELVA',
        contactPhone,
        whatsappNumber,
        whatsappUrl,
        isWhatsappConfigured: Boolean(whatsappUrl),
        contactEmail,
        whatsappDefaultMessage,
        socialLinks: doc?.socialLinks ?? {},
      },
    });
  } catch (err) {
    next(err);
  }
});

settingsRouter.post('/contact', contactLimiter, async (req, res, next) => {
  try {
    const body = contactSubmitSchema.parse(req.body);
    const created = await ContactMessageModel.create({
      ...body,
      status: 'new',
    });

    sendSuccess(
      res,
      {
        messageId: String(created._id),
        confirmationAr: 'تم استلام رسالتك بنجاح وسيتواصل معك فريق TELVA قريباً.',
      },
      201,
    );
  } catch (err) {
    next(err);
  }
});
