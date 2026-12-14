import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { TelvaLogo } from '../../components/brand/TelvaLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useSiteSettings } from '../../context/useSiteSettings';
import { apiRequest, ApiClientError } from '../../lib/apiClient';

export function ContactPage() {
  const { settings, isLoading } = useSiteSettings();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConfirmationMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage('يرجى كتابة الاسم الكامل.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMessage('يرجى كتابة رسالة واضحة لا تقل عن 10 أحرف.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest<{ confirmationAr: string }>('/contact', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
        },
      });
      setConfirmationMessage(res.confirmationAr);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiClientError) {
        const details = err.details as
          | { fieldErrors?: Record<string, string[] | undefined> }
          | undefined;
        const firstFieldMsg = details?.fieldErrors
          ? Object.values(details.fieldErrors).flat().find(Boolean)
          : undefined;
        setErrorMessage(firstFieldMsg || err.message);
      } else {
        setErrorMessage('تعذر إرسال رسالتك حالياً. حاول مرة أخرى.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 py-4">
      <header className="space-y-3">
        <TelvaLogo size="md" />
        <h1 className="text-[28px] sm:text-[34px] font-bold text-[var(--text-primary)]">
          تواصل مع فريق TELVA
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          هل لديك استفسار عن المسارات التعليمية، الاشتراكات، أو تواجه مشكلة
          تقنية؟ يمكنك مراسلتنا مباشرة عبر النموذج التالي أو عبر قنوات التواصل
          المباشر المتاحة.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.45fr] lg:items-start">
        {/* Direct Contact Channels (Admin-managed dynamically) */}
        <div className="space-y-4">
          {/* Dedicated WhatsApp Contact Card */}
          <Card
            variant="surface"
            className="p-5 sm:p-6 space-y-4 border-[#25D366]/35 bg-gradient-to-br from-[var(--bg-card)] to-[#15221A]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-[#111317] shadow-[0_6px_18px_rgba(37,211,102,0.28)]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 fill-current"
                  aria-hidden="true"
                >
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.23-1.63a11.92 11.92 0 0 0 5.83 1.5h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.19-1.24-6.19-3.51-8.43Zm-8.46 18.37h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.7.97.99-3.6-.24-.37a9.9 9.9 0 0 1-1.52-5.3c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.9 7.01c0 5.48-4.46 9.93-9.95 9.93Zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.05 1.02-1.05 2.5s1.07 2.9 1.22 3.1c.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
                </svg>
              </span>
              <div>
                <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                  التواصل عبر واتساب
                </h2>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  تحدث مباشرة مع فريق منصة TELVA
                </p>
              </div>
            </div>

            {isLoading ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                جاري تحميل بيانات الواتساب...
              </p>
            ) : settings.isWhatsappConfigured && settings.whatsappUrl ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-[var(--bg-app)]/70 border border-[var(--border-card)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px]">
                  <span className="text-[var(--text-secondary)]">
                    رقم واتساب المنصة:
                  </span>
                  <span
                    dir="ltr"
                    className="font-code font-semibold text-[#25D366] ltr-inline"
                  >
                    {settings.whatsappNumber}
                  </span>
                </div>

                {settings.whatsappDefaultMessage ? (
                  <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                    ستُفتح المحادثة برسالة ترحيب مقترحة يمكنك تعديلها بحرية قبل
                    الإرسال داخل واتساب.
                  </p>
                ) : (
                  <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                    سيتم فتح محادثة واتساب مباشرة مع فريق المنصة دون الحاجة
                    لتسجيل حساب.
                  </p>
                )}

                <a
                  href={settings.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[18px] bg-[#25D366] px-5 py-3 min-h-[48px] text-[15px] font-bold text-[#111317] shadow-[0_8px_22px_rgba(37,211,102,0.28)] transition-all duration-150 hover:brightness-95 active:scale-[0.99]"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  <span>ابدأ المحادثة على واتساب</span>
                  <ExternalLink className="h-4 w-4 opacity-80" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                التواصل عبر واتساب غير متاح مؤقتاً في الوقت الحالي. يسعدنا
                استقبال رسالتك عبر نموذج التواصل المجاور وسنرد عليك في أقرب وقت.
              </div>
            )}
          </Card>

          {/* Other Direct Contact Details (Phone / Email if configured) */}
          {!isLoading && (settings.contactPhone || settings.contactEmail) ? (
            <Card variant="surface" className="p-5 space-y-3">
              <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
                وسائل تواصل أخرى
              </h2>
              {settings.contactPhone ? (
                <a
                  href={`tel:${settings.contactPhone}`}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 hover:border-[var(--color-mint)]/50 transition-colors"
                >
                  <Phone
                    className="h-5 w-5 text-[var(--color-mint)] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      هاتف المنصة
                    </p>
                    <p
                      dir="ltr"
                      className="text-[14px] font-semibold text-[var(--text-primary)] ltr-inline"
                    >
                      {settings.contactPhone}
                    </p>
                  </div>
                </a>
              ) : null}

              {settings.contactEmail ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 hover:border-[var(--color-mint)]/50 transition-colors"
                >
                  <Mail
                    className="h-5 w-5 text-[var(--color-mint)] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[12px] text-[var(--text-secondary)]">
                      البريد الإلكتروني
                    </p>
                    <p
                      dir="ltr"
                      className="text-[14px] font-semibold text-[var(--text-primary)] ltr-inline truncate"
                    >
                      {settings.contactEmail}
                    </p>
                  </div>
                </a>
              ) : null}
            </Card>
          ) : null}
        </div>

        {/* Real DB-backed Contact Form */}
        <Card variant="surface" className="p-6">
          <h2 className="text-[18px] font-bold text-[var(--text-primary)] mb-4">
            أرسل لنا رسالة
          </h2>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-[var(--color-error)]/50 bg-[#F07883]/10 px-4 py-3 text-[14px] text-[var(--color-error)]"
              >
                {errorMessage}
              </div>
            ) : null}

            {confirmationMessage ? (
              <div
                role="status"
                className="rounded-xl border border-[var(--color-mint)]/50 bg-[var(--color-mint-soft)] px-4 py-3 text-[14px] text-[var(--color-mint)] flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{confirmationMessage}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  الاسم الكامل
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم"
                  className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="contact-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-phone"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  رقم هاتفك للتواصل معك (اختياري)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+2010..."
                  className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)]"
                />
                <p className="text-[11px] text-[var(--text-muted)]">
                  رقمك الشخصي فقط إذا رغبت في أن نعاود الاتصال بك.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-subject"
                  className="block text-[13px] font-medium text-[var(--text-primary)]"
                >
                  الموضوع
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="استفسار عن المسار..."
                  className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className="block text-[13px] font-medium text-[var(--text-primary)]"
              >
                تفاصيل الرسالة
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب رسالتك هنا (10 أحرف على الأقل)..."
                className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)]"
              />
            </div>

            <Button type="submit" variant="mint" isLoading={isSubmitting}>
              <span className="inline-flex items-center gap-2">
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>إرسال الرسالة</span>
              </span>
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
