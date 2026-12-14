import {
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TelvaLogo } from '../../components/brand/TelvaLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useLearningState } from '../../context/useLearningState';

export function AboutPage() {
  const { totalCount, projects } = useLearningState();

  return (
    <div className="space-y-8 py-4">
      <Card variant="gradient" className="p-6 sm:p-10 space-y-5">
        <TelvaLogo size="md" />
        <h1 className="text-[28px] sm:text-[34px] font-bold text-white leading-tight">
          عن منصة TELVA لتعلّم لغة <span className="ltr-inline">C++</span>
        </h1>
        <p className="text-[15px] sm:text-[16px] leading-relaxed text-[var(--text-secondary)] max-w-3xl">
          TELVA منصة تعليمية عربية متخصصة في تعليم البرمجة بلغة{' '}
          <span className="ltr-inline">C++</span> من الأساسيات الأولى وحتى بناء
          المشاريع، بالاعتماد على الفهم البصري للذاكرة والممارسة التدريجية بدلاً
          من الحفظ النظري.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card variant="surface" className="p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mint-soft)] text-[var(--color-mint)]">
            <Cpu className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-[18px] font-bold">لمن صُممت المنصة؟</h2>
          <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
            صُممت للمبتدئين الجادين وطلاب كليات الحاسبات والهندسة وكل من يريد
            فهم الأساسيات، الحلقات، الدوال، المؤشرات، وإدارة الذاكرة بأسلوب عربي
            واضح يحافظ على المصطلحات البرمجية الإنجليزية الدقيقة.
          </p>
        </Card>

        <Card variant="surface" className="p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-mint-soft)] text-[var(--color-mint)]">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-[18px] font-bold">منهجيتنا العملية</h2>
          <ul className="space-y-2 text-[14px] text-[var(--text-secondary)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--color-mint)] shrink-0 mt-1" aria-hidden="true" />
              <span>مسارات متسلسلة ({totalCount} درساً) تقودك خطوة بخطوة.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--color-mint)] shrink-0 mt-1" aria-hidden="true" />
              <span>تمثيل بصري للذاكرة و الـ Call Stack لترى ماذا يحدث خلف الكواليس.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--color-mint)] shrink-0 mt-1" aria-hidden="true" />
              <span>تحكيم فوري للتمارين و {projects.length} مشاريع ختامية تطبيقية.</span>
            </li>
          </ul>
        </Card>
      </div>

      <Card variant="surface" className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[18px] font-bold">جاهز للبدء داخل TELVA؟</h2>
          <p className="text-[13px] text-[var(--text-secondary)]">
            استكشف المسارات التعليمية أو جرّب كتابة كود C++ مباشرة في المختبر.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/map">
            <Button variant="mint">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>تصفح المسارات</span>
              </span>
            </Button>
          </Link>
          <Link to="/playground">
            <Button variant="outline">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-4 w-4 text-[var(--color-mint)]" aria-hidden="true" />
                <span>ساحة التجربة</span>
              </span>
            </Button>
          </Link>
          <Link to="/contact">
            <Button variant="ghost">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-4 w-4" aria-hidden="true" />
                <span>تواصل معنا</span>
              </span>
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
