import { Mail, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useSiteSettings } from '../../context/useSiteSettings';
import { TelvaLogo } from '../brand/TelvaLogo';

export function SiteFooter() {
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const year = new Date().getFullYear();

  const socialEntries = [
    { key: 'github', label: 'GitHub', href: settings.socialLinks?.github },
    { key: 'youtube', label: 'YouTube', href: settings.socialLinks?.youtube },
    { key: 'linkedin', label: 'LinkedIn', href: settings.socialLinks?.linkedin },
  ].filter((s) => Boolean(s.href && s.href.trim().length > 0));

  return (
    <footer className="border-t border-[var(--border-card)] bg-[var(--bg-card)] text-[var(--text-secondary)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-8 py-10 space-y-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-3">
            <Link to="/" className="inline-block">
              <TelvaLogo size="md" />
            </Link>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              منصة TELVA لتعلّم لغة <span className="ltr-inline">C++</span>{' '}
              بطريقة عملية تفاعلية تجمع بين الفهم المرئي للذاكرة، التمارين المتدرجة،
              الاختبارات الفورية، والمشاريع التطبيقية.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
              روابط سريعة
            </h2>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link
                  to="/"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  عن منصة TELVA
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  تواصل معنا
                </Link>
              </li>
              <li>
                <Link
                  to={user ? '/profile' : '/login'}
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  {user ? 'حسابي وتقدمي' : 'تسجيل الدخول'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Tracks & Tools */}
          <div className="space-y-3">
            <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
              المسارات والأدوات
            </h2>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link
                  to="/map?track=cpp-core"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  أساسيات <span className="ltr-inline">C++ Core</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/map?track=cpp-core"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  مسار الحلقات (<span className="ltr-inline">Loops</span>)
                </Link>
              </li>
              <li>
                <Link
                  to="/map?track=functions"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  مسار الدوال (<span className="ltr-inline">Functions</span>)
                </Link>
              </li>
              <li>
                <Link
                  to="/playground"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  ساحة التجربة (<span className="ltr-inline">Playground</span>)
                </Link>
              </li>
              <li>
                <Link
                  to="/projects"
                  className="hover:text-[var(--color-mint)] transition-colors"
                >
                  المشاريع الختامية
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details (Admin-managed) */}
          <div className="space-y-3">
            <h2 className="text-[14px] font-bold text-[var(--text-primary)]">
              التواصل المباشر
            </h2>
            <div className="space-y-2.5 text-[13px]">
              {settings.contactPhone ? (
                <a
                  href={`tel:${settings.contactPhone}`}
                  className="flex items-center gap-2 hover:text-[var(--color-mint)] transition-colors"
                >
                  <Phone className="h-4 w-4 text-[var(--color-mint)] shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="ltr-inline">
                    {settings.contactPhone}
                  </span>
                </a>
              ) : null}

              {settings.contactEmail ? (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="flex items-center gap-2 hover:text-[var(--color-mint)] transition-colors"
                >
                  <Mail className="h-4 w-4 text-[var(--color-mint)] shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="ltr-inline truncate">
                    {settings.contactEmail}
                  </span>
                </a>
              ) : null}

              {settings.isWhatsappConfigured && settings.whatsappUrl ? (
                <a
                  href={settings.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#25D366]/10 px-3 py-1.5 font-semibold text-[#F5F4EE] hover:border-[#25D366] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden="true" />
                  <span>راسلنا على واتساب</span>
                </a>
              ) : null}

              {!settings.contactPhone &&
              !settings.contactEmail &&
              !settings.isWhatsappConfigured ? (
                <Link
                  to="/contact"
                  className="inline-block text-[var(--color-mint)] hover:underline"
                >
                  أرسل رسالة عبر صفحة تواصل معنا ←
                </Link>
              ) : null}

              {socialEntries.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {socialEntries.map((s) => (
                    <a
                      key={s.key}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] hover:border-[var(--color-mint)]"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border-card)] pt-5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-muted)]">
          <p>© {year} TELVA — جميع الحقوق محفوظة.</p>
          <p>
            تعليم <span className="ltr-inline">C++</span> عملي باللغة العربية
          </p>
        </div>
      </div>
    </footer>
  );
}
