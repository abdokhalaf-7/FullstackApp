import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CheckSquare,
  Map,
  Menu,
  Shield,
  Terminal,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useLearningState } from '../../context/useLearningState';
import { FloatingWhatsAppButton } from '../brand/FloatingWhatsAppButton';
import { TelvaLogo } from '../brand/TelvaLogo';
import { Button } from '../ui/Button';
import { SiteFooter } from './SiteFooter';

interface HeaderLink {
  to: string;
  label: string;
  end?: boolean;
}

const GLOBAL_LINKS: HeaderLink[] = [
  { to: '/', label: 'الرئيسية', end: true },
  { to: '/map', label: 'المسارات التعليمية' },
  { to: '/playground', label: 'ساحة التجربة' },
  { to: '/projects', label: 'المشاريع' },
  { to: '/about', label: 'عن المنصة' },
  { to: '/contact', label: 'تواصل معنا' },
];

const MOBILE_LEARNING_NAV = [
  { to: '/map', label: 'الخريطة', icon: Map },
  { to: '/lesson', label: 'الدرس', icon: BookOpen },
  { to: '/quiz', label: 'التمرين', icon: CheckSquare },
  { to: '/playground', label: 'المختبر', icon: Terminal },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { completedCount, totalCount } = useLearningState();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isWideSurface =
    location.pathname === '/' ||
    location.pathname === '/about' ||
    location.pathname === '/contact' ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/playground') ||
    location.pathname.startsWith('/projects');

  const showMobileLearningBar = Boolean(user);

  return (
    <div className="min-h-dvh bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Global Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-card)] bg-[var(--bg-card)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:px-8 h-16">
          {/* Logo */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex items-center gap-2.5 shrink-0 focus-visible:rounded-lg"
            aria-label="TELVA الصفحة الرئيسية"
          >
            <TelvaLogo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-1"
          >
            {GLOBAL_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Actions (Desktop & Mobile Quick Auth) */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <span className="hidden xl:inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                  <strong className="text-[var(--color-mint)]">
                    {completedCount}
                  </strong>
                  <span>/ {totalCount} درس</span>
                </span>

                {user.role === 'admin' ? (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      [
                        'hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold border transition-colors',
                        isActive
                          ? 'bg-[var(--color-mint)] text-[#111317] border-[var(--color-mint)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--color-mint)]/60',
                      ].join(' ')
                    }
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>الإدارة</span>
                  </NavLink>
                ) : null}

                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    [
                      'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold border transition-colors whitespace-nowrap',
                      isActive
                        ? 'border-[var(--color-mint)] bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--color-mint)]/50',
                    ].join(' ')
                  }
                >
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حسابي</span>
                </NavLink>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login">
                  <Button
                    variant="outline"
                    className="min-h-[38px] py-1.5 px-3.5 text-[13px] rounded-xl"
                  >
                    تسجيل الدخول
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant="mint"
                    className="min-h-[38px] py-1.5 px-4 text-[13px] rounded-xl"
                  >
                    ابدأ الآن
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Menu */}
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="lg:hidden overflow-hidden border-t border-[var(--border-card)] bg-[var(--bg-card)]"
            >
              <nav
                aria-label="قائمة الهاتف"
                className="mx-auto max-w-6xl px-4 py-3 space-y-1.5"
              >
                {GLOBAL_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      [
                        'block rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition-colors',
                        isActive
                          ? 'bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
                      ].join(' ')
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                {user?.role === 'admin' ? (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3.5 py-2.5 text-[14px] font-bold text-[var(--color-mint)] hover:bg-[var(--bg-elevated)]"
                  >
                    لوحة تحكم الإدارة
                  </NavLink>
                ) : null}

                {!user ? (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button
                        variant="outline"
                        fullWidth
                        className="min-h-[42px] py-2 text-[13px]"
                      >
                        تسجيل الدخول
                      </Button>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Button
                        variant="mint"
                        fullWidth
                        className="min-h-[42px] py-2 text-[13px]"
                      >
                        حساب جديد
                      </Button>
                    </Link>
                  </div>
                ) : null}
              </nav>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Main Page Content */}
      <main
        className={[
          'flex-1 min-w-0',
          showMobileLearningBar ? 'pb-20 md:pb-12' : 'pb-12',
        ].join(' ')}
      >
        <div
          className={[
            'mx-auto w-full px-4 pt-6 sm:px-6 md:px-8 md:pt-8',
            isWideSurface ? 'max-w-6xl' : 'max-w-[540px] md:max-w-[780px]',
          ].join(' ')}
        >
          {children}
        </div>
      </main>

      {/* Global Footer */}
      <div className={showMobileLearningBar ? 'pb-16 md:pb-0' : ''}>
        <SiteFooter />
      </div>

      {/* Floating WhatsApp CTA (renders only if Admin configured WhatsApp number) */}
      <FloatingWhatsAppButton />

      {/* Quick Mobile Learning Bottom Navigation for Authenticated Students */}
      {showMobileLearningBar ? (
        <nav
          aria-label="التنقل التعليمي السريع"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-card)] bg-[var(--bg-card)]/95 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
            {MOBILE_LEARNING_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      'min-h-[44px] min-w-[68px] inline-flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[12px] font-semibold transition-colors',
                      isActive
                        ? 'text-[var(--color-mint)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
