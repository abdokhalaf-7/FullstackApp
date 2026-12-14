import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FloatingWhatsAppButton } from '../components/brand/FloatingWhatsAppButton';
import { TelvaLogo } from '../components/brand/TelvaLogo';
import { SiteFooter } from '../components/layout/SiteFooter';
import { CodeBlock } from '../components/ui/CodeBlock';
import { ProgressRing } from '../components/ui/ProgressRing';
import { AuthContext } from '../context/authStore';
import { LearningStateContext } from '../context/learningStateStore';
import {
  SETTINGS_REVALIDATE_COOLDOWN_MS,
  SiteSettingsProvider,
} from '../context/SiteSettingsContext';
import {
  DEFAULT_SITE_SETTINGS,
  SiteSettingsContext,
  type PublicContactSettings,
} from '../context/siteSettingsStore';
import { POINTER_LESSON_DETAIL } from '../data/mockCurriculum';
import { MemoryAnimationBuilder } from '../features/admin/MemoryAnimationBuilder';
import { LandingPage } from '../features/auth/LandingPage';
import { LoginPage } from '../features/auth/LoginPage';
import { CourseMapPage } from '../features/curriculum/CourseMapPage';
import { MemoryAnimationPlayer } from '../features/lessons/MemoryAnimationPlayer';
import { ContactPage } from '../features/public/ContactPage';

afterEach(() => {
  cleanup();
});

function renderWithProviders(
  ui: React.ReactNode,
  settingsOverride?: Partial<PublicContactSettings>,
) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: null,
          isLoading: false,
          login: vi.fn(),
          register: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
        }}
      >
        <SiteSettingsContext.Provider
          value={{
            settings: { ...DEFAULT_SITE_SETTINGS, ...settingsOverride },
            isLoading: false,
            refreshSettings: vi.fn(),
          }}
        >
          <LearningStateContext.Provider
            value={{
              tracks: [
                {
                  id: 't1',
                  slug: 'cpp-core',
                  titleEn: 'C++ Core',
                  titleAr: 'المسار الأساسي',
                  description: 'core',
                  order: 1,
                },
                {
                  id: 't2',
                  slug: 'functions',
                  titleEn: 'Functions',
                  titleAr: 'مسار الدوال',
                  description: 'functions',
                  order: 2,
                },
              ],
              units: [
                {
                  id: 'u1',
                  trackSlug: 'cpp-core',
                  order: 1,
                  title: 'Basics',
                  slug: 'basics',
                  lessons: [
                    {
                      id: 'l1',
                      trackSlug: 'cpp-core',
                      lessonNumber: 1,
                      unitId: 'u1',
                      slug: 'intro',
                      title: 'Variables',
                      estimatedMinutes: 5,
                      contentTags: 'فيديو',
                      status: 'current',
                    },
                  ],
                },
                {
                  id: 'u2',
                  trackSlug: 'functions',
                  order: 9,
                  title: 'الدوال: الأساسيات والنطاق',
                  slug: 'fn-basics',
                  lessons: [
                    {
                      id: 'l2',
                      trackSlug: 'functions',
                      lessonNumber: 57,
                      unitId: 'u2',
                      slug: 'fn-intro',
                      title: 'مقدمة في الدوال',
                      estimatedMinutes: 8,
                      contentTags: 'تمارين',
                      status: 'upcoming',
                    },
                  ],
                },
              ],
              projects: [
                {
                  id: 'p1',
                  itemNumber: 57,
                  title: 'Text Adventure Game',
                  slug: 'text-adventure',
                  summary: 'مشروع لعبة نصية',
                  skills: ['Loops', 'Functions'],
                },
              ],
              completedCount: 0,
              totalCount: 2,
              activeLessonSlug: 'intro',
              isLoading: false,
              error: null,
              refreshCurriculum: vi.fn(),
              setActiveLessonSlug: vi.fn(),
            }}
          >
            {ui}
          </LearningStateContext.Provider>
        </SiteSettingsContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('TELVA Platform UI Components & Pages', () => {
  it('renders ProgressRing with completed/total counters', () => {
    render(<ProgressRing completed={28} total={56} />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByText('من 56')).toBeInTheDocument();
  });

  it('renders CodeBlock strictly LTR', () => {
    const { container } = render(<CodeBlock code="int x = 5;" />);
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute('dir', 'ltr');
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('advances MemoryAnimationPlayer steps and mutates x to 9 on dereference', () => {
    render(
      <MemoryAnimationPlayer
        animation={POINTER_LESSON_DETAIL.animationBlocks[0]}
      />,
    );

    expect(screen.getByText('خطوة 1 من 4')).toBeInTheDocument();
    const nextButton = screen.getByRole('button', { name: 'التالي' });

    fireEvent.click(nextButton);
    expect(screen.getByText('خطوة 2 من 4')).toBeInTheDocument();
    expect(screen.getByText(/address 0x10 بقيمة 5/)).toBeInTheDocument();
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(nextButton);
    expect(screen.getByText('خطوة 3 من 4')).toBeInTheDocument();

    fireEvent.click(nextButton);
    expect(screen.getByText('خطوة 4 من 4')).toBeInTheDocument();
    expect(screen.getByText(/فتصبح x = 9/)).toBeInTheDocument();
    expect(screen.getAllByText('9').length).toBeGreaterThanOrEqual(2);
  });

  it('allows building memory animations visually in MemoryAnimationBuilder without raw JSON', () => {
    const onChange = vi.fn();
    render(<MemoryAnimationBuilder animations={[]} onChange={onChange} />);

    fireEvent.click(
      screen.getByRole('button', { name: 'إضافة أنيميشن ذاكرة جديد' }),
    );
    expect(onChange).toHaveBeenCalledTimes(1);
    const created = onChange.mock.calls[0][0];
    expect(Array.isArray(created)).toBe(true);
    expect(created[0].steps.length).toBe(1);
  });

  it('renders CourseMapPage with Core & Functions track switcher tabs', () => {
    renderWithProviders(<CourseMapPage />);

    expect(screen.getByRole('tab', { name: /جميع المسارات/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /المسار الأساسي/ })).toBeInTheDocument();
    const fnTab = screen.getByRole('tab', { name: /مسار الدوال/ });
    expect(fnTab).toBeInTheDocument();

    fireEvent.click(fnTab);
    expect(screen.getAllByText('مقدمة في الدوال').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Variables')).not.toBeInTheDocument();
  });

  it('renders LoginPage with TELVA brand logo and explicit accessible labels', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByAltText('TELVA')).toHaveAttribute(
      'src',
      '/telva-logo.webp',
    );
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeInTheDocument();
    expect(screen.getByLabelText('كلمة المرور')).toBeInTheDocument();
  });

  it('renders TelvaLogo untouched and toggles FloatingWhatsAppButton + Footer cleanly based on admin settings', () => {
    renderWithProviders(<TelvaLogo size="md" />);
    const logo = screen.getByAltText('TELVA');
    expect(logo).toHaveAttribute('src', '/telva-logo.webp');

    cleanup();

    // When unconfigured: FloatingWhatsAppButton is hidden cleanly
    const { container: unconf } = renderWithProviders(<FloatingWhatsAppButton />);
    expect(unconf.firstChild).toBeNull();

    cleanup();

    // When configured by admin: FloatingWhatsAppButton & SiteFooter show real number & wa.me URL
    renderWithProviders(
      <>
        <FloatingWhatsAppButton />
        <SiteFooter />
      </>,
      {
        contactPhone: '+201005550199',
        whatsappNumber: '+201005550199',
        whatsappUrl: 'https://wa.me/201005550199',
        isWhatsappConfigured: true,
        contactEmail: 'hello@telva.edu',
      },
    );

    const floatWa = screen.getByRole('link', { name: 'تواصل معنا عبر واتساب' });
    expect(floatWa).toHaveAttribute('href', 'https://wa.me/201005550199');
    expect(screen.getByText('+201005550199')).toBeInTheDocument();
    expect(screen.getByText('hello@telva.edu')).toBeInTheDocument();
  });

  it('renders expanded TELVA LandingPage with Hero CTAs, Tracks, How It Works, Projects, FAQ accordion, and ContactPage', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByRole('button', { name: 'ابدأ التعلم' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'جرّب الكود' })).toBeInTheDocument();
    expect(screen.getByText('عن منصة TELVA')).toBeInTheDocument();
    expect(screen.getByText('Text Adventure Game')).toBeInTheDocument();

    // FAQ Accordion toggle
    const faqBtn = screen.getByRole('button', {
      name: /ما المميز في مسار الدوال/,
    });
    expect(faqBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faqBtn);
    expect(faqBtn).toHaveAttribute('aria-expanded', 'true');

    cleanup();

    // Unconfigured WhatsApp on ContactPage shows friendly unavailable message with NO fake button
    renderWithProviders(<ContactPage />);
    expect(
      screen.getByText(/التواصل عبر واتساب غير متاح مؤقتاً/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /ابدأ المحادثة على واتساب/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByLabelText('رقم هاتفك للتواصل معك (اختياري)'),
    ).toBeInTheDocument();

    cleanup();

    // Configured WhatsApp renders the same settings.whatsappUrl on both ContactPage & FloatingWhatsAppButton
    const waUrl =
      'https://wa.me/201005550199?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B';
    renderWithProviders(
      <>
        <FloatingWhatsAppButton />
        <ContactPage />
      </>,
      {
        contactPhone: '+201005550199',
        whatsappNumber: '+201005550199',
        whatsappDefaultMessage: 'مرحباً',
        whatsappUrl: waUrl,
        isWhatsappConfigured: true,
      },
    );
    expect(screen.getByLabelText('الاسم الكامل')).toBeInTheDocument();
    expect(screen.getByLabelText('تفاصيل الرسالة')).toBeInTheDocument();

    const contactWaBtn = screen.getByRole('link', {
      name: /ابدأ المحادثة على واتساب/,
    });
    const floatingWaBtn = screen.getByRole('link', {
      name: 'تواصل معنا عبر واتساب',
    });
    expect(contactWaBtn).toHaveAttribute('href', waUrl);
    expect(floatingWaBtn).toHaveAttribute('href', waUrl);
  });

  it('revalidates SiteSettingsProvider on focus/visibility after cooldown, updates FloatingWhatsAppButton, and cleans up listeners', async () => {
    const initialSettings = {
      brandName: 'TELVA',
      contactPhone: '+201000000001',
      whatsappNumber: '+201000000001',
      whatsappUrl: 'https://wa.me/201000000001',
      isWhatsappConfigured: true,
      contactEmail: '',
      whatsappDefaultMessage: '',
      socialLinks: {},
    };
    const updatedSettings = {
      ...initialSettings,
      whatsappNumber: '+201099998888',
      whatsappDefaultMessage: 'أهلاً TELVA',
      whatsappUrl:
        'https://wa.me/201099998888?text=%D8%A3%D9%87%D9%84%D8%A7%D9%8B%20TELVA',
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { settings: initialSettings } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { settings: updatedSettings } }),
      });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const removeWindowSpy = vi.spyOn(window, 'removeEventListener');
    const removeDocSpy = vi.spyOn(document, 'removeEventListener');

    try {
      const { unmount } = render(
        <MemoryRouter>
          <SiteSettingsProvider>
            <FloatingWhatsAppButton />
          </SiteSettingsProvider>
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(
          screen.getByRole('link', { name: 'تواصل معنا عبر واتساب' }),
        ).toHaveAttribute('href', 'https://wa.me/201000000001');
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Focus inside cooldown window does NOT re-fetch unnecessarily
      nowSpy.mockReturnValue(1_000_000 + 2_000);
      fireEvent(window, new Event('focus'));
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Focus past cooldown re-fetches and propagates updated number + greeting
      nowSpy.mockReturnValue(1_000_000 + SETTINGS_REVALIDATE_COOLDOWN_MS + 100);
      fireEvent(window, new Event('focus'));

      await waitFor(() => {
        expect(
          screen.getByRole('link', { name: 'تواصل معنا عبر واتساب' }),
        ).toHaveAttribute('href', updatedSettings.whatsappUrl);
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      unmount();
      expect(removeWindowSpy).toHaveBeenCalledWith(
        'focus',
        expect.any(Function),
      );
      expect(removeDocSpy).toHaveBeenCalledWith(
        'visibilitychange',
        expect.any(Function),
      );
    } finally {
      globalThis.fetch = originalFetch;
      nowSpy.mockRestore();
      removeWindowSpy.mockRestore();
      removeDocSpy.mockRestore();
    }
  });
});
