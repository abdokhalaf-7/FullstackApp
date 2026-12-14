import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  FolderGit2,
  FunctionSquare,
  Layers,
  PlayCircle,
  Repeat,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TelvaLogo } from '../../components/brand/TelvaLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/useAuth';
import { useLearningState } from '../../context/useLearningState';

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'تعلّم الفكرة بوضوح',
    desc: 'شرح عربي منظم يربط كل مفهوم بسياقه العملي دون تعقيد أو حشو.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'شاهد الشرح والفيديو',
    desc: 'مقاطع قصيرة مركّزة تشرح الخطوات الأساسية مع إمكانية استكمال المشاهدة من حيث توقفت.',
    icon: PlayCircle,
  },
  {
    step: '03',
    title: 'استكشف حركة الذاكرة',
    desc: 'تتبّع المتغيرات والمؤشرات وإطارات الـ Call Stack خطوة بخطوة بالأنيميشن التفاعلي.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'درّب يدك على التمارين',
    desc: 'تدرّج من تتبّع المخرجات وإصلاح الأخطاء حتى كتابة الدوال بنفسك.',
    icon: Code2,
  },
  {
    step: '05',
    title: 'اختبر فهمك بالبوابات',
    desc: 'أسئلة تفاعلية وفحص فوري للتأكد من استيعاب الدرس قبل الانتقال للتالي.',
    icon: CheckCircle2,
  },
  {
    step: '06',
    title: 'طبّق في مشاريع متكاملة',
    desc: 'اربط ما تعلمته ببناء مشاريع حقيقية مع معايير قبول ومتابعة تقدمك.',
    icon: FolderGit2,
  },
];

const WHY_TELVA_ITEMS = [
  {
    title: 'مسارات تعليمية مترابطة',
    desc: 'تسلسل منطقي يبدأ من الأساسيات ثم الحلقات، ويحوّل نفس المسائل إلى دوال حقيقية في مسار Functions.',
  },
  {
    title: 'تمارين تفاعلية بتحكيم آلي',
    desc: 'تحقق من صحة دوالك أمام حالات اختبار مرئية ومخفية مع تغذية راجعة واضحة لكل خطأ.',
  },
  {
    title: 'تصوّر حي للذاكرة والـ Stack',
    desc: 'تفهم كيف يتصرف التمرير بالقيمة والمرجع و الـ Recursion بصرياً داخل المتصفح.',
  },
  {
    title: 'تتبع دقيق للتقدم والاختبارات',
    desc: 'لوحة طالب تحفظ تقدم الدروس، نتائج الاختبارات، وإنجاز معايير كل مشروع.',
  },
  {
    title: 'واجهة عربية مريحة + كود LTR',
    desc: 'تصميم RTL طبيعي للشرح والتمارين مع محرر وأكواد باتجاه LTR قياسي واضح.',
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-level',
    q: 'هل تناسب TELVA المبتدئين في البرمجة؟',
    a: 'نعم. يبدأ المسار الأساسي من الصفر تماماً (المتغيرات والإدخال والإخراج)، ثم يتدرج بك نحو الحلقات، الدوال، المؤشرات، البرمجة الكائنية، وحتى المشاريع الختامية.',
  },
  {
    id: 'faq-lang',
    q: 'لماذا الشرح بالعربية مع الإبقاء على المصطلحات الإنجليزية؟',
    a: 'الشرح باللغة العربية يزيل حاجز الفهم في البداية، بينما الإبقاء على مصطلحات مثل Pointers و Parameters و Call Stack بالإنجليزية يؤهلك لقراءة التوثيق الرسمي والعمل في سوق البرمجيات بسهولة.',
  },
  {
    id: 'faq-playground',
    q: 'هل أحتاج لتثبيت برامج على جهازي للبدء؟',
    a: 'لا. تضم TELVA ساحة تجربة (C++ Playground) مدمجة في المتصفح مع محرر Monaco لتشغيل الأكواد وتجربة المدخلات مباشرة.',
  },
  {
    id: 'faq-functions',
    q: 'ما المميز في مسار الدوال (Functions Track)؟',
    a: 'بدلاً من التعريفات النظرية المجردة، يعيد مسار الدوال استخدام مسائل مألوفة من الأساسيات والحلقات ويعلمك كيف تحوّلها إلى دوال منظمة قابلة لإعادة الاستخدام.',
  },
  {
    id: 'faq-mobile',
    q: 'هل يمكنني التعلّم من الهاتف؟',
    a: 'نعم. المنصة مصممة بالأساس لتكون متجاوبة بالكامل بدءاً من شاشات الهواتف الصغيرة (360px) وحتى الحواسيب المكتبية.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { units, totalCount, projects } = useLearningState();
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const coreUnits = units.filter((u) => u.trackSlug !== 'functions');
  const coreCount = coreUnits.reduce((sum, u) => sum + u.lessons.length, 0);
  const functionsUnits = units.filter((u) => u.trackSlug === 'functions');
  const functionsCount = functionsUnits.reduce(
    (sum, u) => sum + u.lessons.length,
    0,
  );

  return (
    <div className="space-y-14 py-2 sm:py-4">
      {/* 1. HERO SECTION */}
      <section aria-label="المقدمة">
        <Card
          variant="gradient"
          className="p-6 sm:p-10 md:p-12 border-[var(--color-mint)]/25 relative overflow-hidden"
        >
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111317]/75 px-3.5 py-2">
                <TelvaLogo size="sm" />
                <span className="text-[12px] font-semibold text-[var(--color-mint)]">
                  منصة تعلّم C++ التفاعلية
                </span>
              </div>

              <h1 className="text-[30px] sm:text-[40px] font-extrabold text-[var(--text-primary)] leading-[1.2]">
                تعلّم <span className="ltr-inline text-[var(--color-mint)]">C++</span>{' '}
                بالفهم الحقيقي، التنفيذ، وبناء المشاريع مع{' '}
                <span className="ltr-inline">TELVA</span>
              </h1>

              <p className="text-[15px] sm:text-[17px] leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                منصة تعليمية تفاعلية تجمع بين الشرح العربي الواضح، أنيميشن تتبّع الذاكرة،
                التمارين العملية المتدرجة، تنفيذ الأكواد في المتصفح، ومشاريع تطبيقية
                تربط المفاهيم بالواقع البرمجي.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to={user ? '/map' : '/register'}>
                  <Button variant="mint" className="min-h-[50px] px-7 text-[15px]">
                    <span className="inline-flex items-center gap-2">
                      <span>ابدأ التعلم</span>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Button>
                </Link>

                <Link to="/playground">
                  <Button variant="blue" className="min-h-[50px] px-6 text-[15px]">
                    <span className="inline-flex items-center gap-2">
                      <Terminal
                        className="h-4 w-4 text-[var(--color-mint)]"
                        aria-hidden="true"
                      />
                      <span>جرّب الكود</span>
                    </span>
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Animated Interactive Code & Memory Preview */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.08 }}
              className="rounded-[20px] border border-[var(--border-subtle)] bg-[#111317]/95 p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-card)] pb-3 text-[12px]">
                <span className="font-code text-[var(--color-mint)] ltr-inline">
                  telva_memory_trace.cpp
                </span>
                <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-mint)]">
                  C++17
                </span>
              </div>

              <pre
                dir="ltr"
                className="font-code text-[13px] leading-relaxed text-[#F5F4EE] overflow-x-auto"
              >
                <code>{`void swap(int& a, int& b) {\n    int temp = a;\n    a = b;\n    b = temp;\n}\n\nint x = 5, y = 9;\nswap(x, y); // x = 9, y = 5`}</code>
              </pre>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-card)] text-center font-code text-[12px]">
                <div className="rounded-xl border border-[var(--color-mint)]/45 bg-[var(--bg-card)] p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)]">main::x (0x20)</p>
                  <p className="text-[16px] font-bold text-[var(--color-mint)]">9</p>
                </div>
                <div className="rounded-xl border border-[var(--color-mint)]/45 bg-[var(--bg-card)] p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)]">main::y (0x24)</p>
                  <p className="text-[16px] font-bold text-[var(--color-mint)]">5</p>
                </div>
              </div>
            </motion.div>
          </div>
        </Card>
      </section>

      {/* 2. ABOUT TELVA */}
      <section id="about" className="grid gap-5 md:grid-cols-[1.15fr_1fr] md:items-center">
        <div className="space-y-3">
          <p className="text-[13px] font-bold text-[var(--color-mint)]">
            عن منصة TELVA
          </p>
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)] leading-snug">
            تعلّم البرمجة بفهم ما يدور داخل الذاكرة، وليس بنسخ القوالب
          </h2>
          <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
            تساعدك TELVA — سواء كنت تبدأ رحلتك البرمجية الأولى أو تدرس علوم الحاسب —
            على تحويل القواعد المجردة إلى حدس برمجي عملي. كل درس يجمع بين الشرح
            العربي السلس، المحاكاة البصرية، التمارين المباشرة، وبوابات التقييم.
          </p>
          <div className="pt-1">
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--color-mint)] hover:underline"
            >
              <span>اقرأ المزيد عن منهجيتنا</span>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Card variant="surface" className="p-4 space-y-1.5">
            <p className="text-[15px] font-bold text-[var(--text-primary)]">
              منهج عملي متكامل
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {totalCount} درساً مقسمة على مسارات مترابطة من الصفر إلى التطبيق.
            </p>
          </Card>
          <Card variant="surface" className="p-4 space-y-1.5">
            <p className="text-[15px] font-bold text-[var(--text-primary)]">
              مشاريع تطبيقية
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {projects.length} مشاريع ختامية بقوائم تحقق وملاحظات محفوظة.
            </p>
          </Card>
        </div>
      </section>

      {/* 3. LEARNING TRACKS */}
      <section aria-labelledby="tracks-heading" className="space-y-5">
        <div className="space-y-1">
          <p className="text-[13px] font-bold text-[var(--color-mint)]">
            المسارات التعليمية
          </p>
          <h2
            id="tracks-heading"
            className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)]"
          >
            اختر مسارك وابدأ التطبيق من الخطوة الأولى
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Track 1: C++ Core */}
          <Card variant="surface" className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mint-soft)] text-[var(--color-mint)]">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                  {coreUnits.length || 8} وحدات · {coreCount || 56} درساً
                </span>
              </div>
              <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
                أساسيات <span className="ltr-inline">C++ Core</span>
              </h3>
              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                المدخل الشامل للغة: المتغيرات، الشروط، المصفوفات، المؤشرات والذاكرة،
                البرمجة الكائنية، و <span className="ltr-inline">STL</span>.
              </p>
            </div>
            <Link to="/map?track=cpp-core" className="block">
              <Button variant="outline" fullWidth className="min-h-[42px] py-2 text-[13px]">
                فتح مسار C++ Core
              </Button>
            </Link>
          </Card>

          {/* Track 2: Loops */}
          <Card variant="surface" className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mint-soft)] text-[var(--color-mint)]">
                  <Repeat className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[12px] text-[var(--text-secondary)]">
                  منطق التكرار
                </span>
              </div>
              <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
                الحلقات — <span className="ltr-inline">Loops</span>
              </h3>
              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                إتقان <span className="ltr-inline">for / while</span>، العدادات،
                تتبّع الحلقات المتداخلة، ومعالجة الأرقام والسلاسل خطوة بخطوة.
              </p>
            </div>
            <Link to="/map?track=cpp-core" className="block">
              <Button variant="outline" fullWidth className="min-h-[42px] py-2 text-[13px]">
                تصفح دروس التحكم والحلقات
              </Button>
            </Link>
          </Card>

          {/* Track 3: Functions */}
          <Card
            variant="elevated"
            className="p-5 flex flex-col justify-between space-y-4 border-[var(--color-mint)]/40"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mint)] text-[#111317]">
                  <FunctionSquare className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[var(--color-mint-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-mint)] tabular-nums">
                  {functionsUnits.length || 3} وحدات · {functionsCount || 9} دروس
                </span>
              </div>
              <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
                الدوال — <span className="ltr-inline">Functions</span>
              </h3>
              <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                حوّل مسائل الأساسيات والحلقات إلى دوال احترافية: المعاملات، القيم
                المرجعة، النطاق، المراجع، الاستدعاء الذاتي، ومحلل الأرقام.
              </p>
            </div>
            <Link to="/map?track=functions" className="block">
              <Button variant="mint" fullWidth className="min-h-[42px] py-2 text-[13px]">
                ابدأ مسار الدوال الآن
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* 4. HOW LEARNING WORKS */}
      <section aria-labelledby="how-heading" className="space-y-5">
        <div className="space-y-1">
          <p className="text-[13px] font-bold text-[var(--color-mint)]">
            كيف تعمل رحلة التعلّم؟
          </p>
          <h2
            id="how-heading"
            className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)]"
          >
            6 خطوات متدرجة من الفهم النظري إلى التطبيق الحقيقي
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} variant="surface" className="p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--color-mint)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-code text-[12px] font-bold text-[var(--text-muted)]">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. INTERACTIVE PLAYGROUND */}
      <section aria-labelledby="playground-heading">
        <Card variant="surface" className="p-6 sm:p-8 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-mint-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--color-mint)]">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ساحة التجربة التفاعلية</span>
            </span>
            <h2
              id="playground-heading"
              className="text-[24px] font-bold text-[var(--text-primary)]"
            >
              اكتب كود <span className="ltr-inline">C++</span> واختبره مباشرة من المتصفح
            </h2>
            <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
              تعتمد ساحة التجربة على محرر <span className="ltr-inline">Monaco</span>{' '}
              باتجاه LTR قياسي، مع دعم تمرير المدخلات (<span className="ltr-inline">stdin</span>)
              وعرض رسائل الترجمة والمخرجات بوضوح تام، بالإضافة إلى تحكيم الدوال داخل الدروس.
            </p>
            <div className="pt-1">
              <Link to="/playground">
                <Button variant="mint" className="min-h-[44px] px-6 text-[14px]">
                  افتح ساحة التجربة الآن
                </Button>
              </Link>
            </div>
          </div>

          <div
            dir="ltr"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[#111317] p-4 font-code text-[12px] text-[var(--text-secondary)] space-y-2"
          >
            <p className="text-[var(--color-mint)]">// Input (stdin): 4 9</p>
            <p className="text-[#F5F4EE]">
              cout &lt;&lt; maxOfTwo(a, b) &lt;&lt; endl;
            </p>
            <div className="rounded-lg bg-[var(--bg-card)] border border-[var(--border-card)] p-2.5 text-[var(--color-mint)]">
              stdout &gt; 9
            </div>
          </div>
        </Card>
      </section>

      {/* 6. CAPSTONE PROJECTS */}
      <section aria-labelledby="projects-showcase-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[13px] font-bold text-[var(--color-mint)]">
              المشاريع الختامية والتعلّم العملي
            </p>
            <h2
              id="projects-showcase-heading"
              className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)]"
            >
              تطبيق عملي لما تعلمته في مشاريع كاملة
            </h2>
          </div>
          <Link
            to="/projects"
            className="text-[14px] font-semibold text-[var(--color-mint)] hover:underline"
          >
            استعراض كل المشاريع ←
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {projects.map((project) => (
            <Card key={project.id} variant="surface" className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-[var(--color-mint)]">
                  مشروع تطبيقي #{project.itemNumber}
                </span>
                <h3 className="ltr-inline text-[17px] font-bold text-[var(--text-primary)]">
                  {project.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {project.summary}
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {project.skills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="ltr-inline rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <Link to={`/projects/${project.slug}`} className="block">
                  <Button variant="outline" fullWidth className="min-h-[40px] py-1.5 text-[13px]">
                    تفاصيل المشروع
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 7. WHY TELVA */}
      <section aria-labelledby="why-heading" className="space-y-5">
        <div className="space-y-1">
          <p className="text-[13px] font-bold text-[var(--color-mint)]">
            لماذا TELVA؟
          </p>
          <h2
            id="why-heading"
            className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)]"
          >
            بيئة تعليمية مبنية على الوضوح والممارسة المستمرة
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_TELVA_ITEMS.map((item) => (
            <Card key={item.title} variant="elevated" className="p-5 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--color-mint)] shrink-0" aria-hidden="true" />
                <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {item.desc}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section aria-labelledby="faq-heading" className="space-y-5">
        <div className="space-y-1">
          <p className="text-[13px] font-bold text-[var(--color-mint)]">
            الأسئلة الشائعة
          </p>
          <h2
            id="faq-heading"
            className="text-[24px] sm:text-[28px] font-bold text-[var(--text-primary)]"
          >
            إجابات سريعة قبل أن تبدأ
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <Card key={item.id} variant="surface" className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`panel-${item.id}`}
                  onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-right cursor-pointer hover:bg-[var(--bg-elevated)]/60 transition-colors"
                >
                  <span className="text-[15px] font-bold text-[var(--text-primary)]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={[
                      'h-4 w-4 text-[var(--color-mint)] shrink-0 transition-transform duration-200',
                      isOpen ? 'rotate-180' : '',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                </button>
                {isOpen ? (
                  <div
                    id={`panel-${item.id}`}
                    className="px-5 pb-4 pt-1 text-[14px] leading-relaxed text-[var(--text-secondary)] border-t border-[var(--border-card)]"
                  >
                    {item.a}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section aria-label="ابدأ الآن">
        <Card variant="gradient" className="p-7 sm:p-10 text-center space-y-5 border-[var(--color-mint)]/30">
          <h2 className="text-[24px] sm:text-[30px] font-extrabold text-[var(--text-primary)]">
            ابدأ رحلتك في تعلّم <span className="ltr-inline">C++</span> اليوم مع TELVA
          </h2>
          <p className="mx-auto max-w-xl text-[15px] text-[var(--text-secondary)] leading-relaxed">
            استكشف الخريطة التعليمية، جرّب الأمثلة في المتصفح، وحل التمارين خطوة بخطوة.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={user ? '/map' : '/register'}>
              <Button variant="mint" className="px-7">
                {user ? 'الانتقال لخريطة التعلم' : 'إنشاء حساب وبدء التعلم'}
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" className="px-6">
                تواصل معنا للاستفسارات
              </Button>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
