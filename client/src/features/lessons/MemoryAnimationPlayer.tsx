import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CodeBlock } from '../../components/ui/CodeBlock';
import type { MemoryAnimationBlock, MemoryCellState } from '../../types/learning';

interface MemoryAnimationPlayerProps {
  animation: MemoryAnimationBlock;
}

function getCellStyle(cell: MemoryCellState): string {
  if (cell.highlight === 'mutated') {
    return 'border-solid border-[var(--color-mint)] bg-[var(--color-mint-soft)] shadow-[0_0_20px_rgba(131,216,194,0.22)]';
  }
  if (cell.highlight === 'active') {
    return 'border-solid border-[var(--color-mint)]/85 bg-[#121D38]';
  }
  if (cell.highlight === 'target') {
    return 'border-solid border-[#5C7CFA]/80 bg-[#121D38]';
  }
  return 'border-dashed border-[#34436D] bg-[#131C35]/80';
}

export function MemoryAnimationPlayer({ animation }: MemoryAnimationPlayerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const steps = animation.steps;
  const totalSteps = steps.length;
  const currentStep = steps[stepIndex] ?? steps[0];

  const isAtEnd = stepIndex >= totalSteps - 1;
  const hasPointerArrow = currentStep.cells.some(
    (cell) => cell.type === 'pointer' && cell.pointsToId,
  );

  useEffect(() => {
    if (!isAutoPlaying) return;

    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= totalSteps - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying, totalSteps]);

  const handlePlayToggle = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      return;
    }
    if (isAtEnd) {
      setStepIndex(0);
    } else if (stepIndex === 0) {
      setStepIndex(1);
    }
    setIsAutoPlaying(true);
  };

  const handleNext = () => {
    setIsAutoPlaying(false);
    setStepIndex((prev) => (prev < totalSteps - 1 ? prev + 1 : 0));
  };

  const handlePrev = () => {
    setIsAutoPlaying(false);
    setStepIndex((prev) => (prev > 0 ? prev - 1 : 0));
  };

  const handleReplay = () => {
    setIsAutoPlaying(false);
    setStepIndex(0);
  };

  return (
    <div className="space-y-4">
      {/* Memory Visualization Surface */}
      <Card variant="surface" className="p-5 sm:p-6">
        <p className="text-center text-[13px] font-medium text-[var(--text-secondary)] mb-5 ltr-inline w-full">
          {animation.title}
        </p>

        {/* Keep memory cell layout LTR so addresses (0x10 -> 0x14) and pointer arrows read cleanly */}
        <div
          dir="ltr"
          className="relative mx-auto flex max-w-[360px] items-center justify-around gap-4 py-3"
        >
          {/* Animated SVG arrow from p (right cell) to x (left cell) */}
          {hasPointerArrow ? (
            <motion.svg
              viewBox="0 0 120 34"
              className="pointer-events-none absolute left-1/2 -top-2 h-8 w-28 -translate-x-1/2 overflow-visible"
              initial={{ opacity: 0, pathLength: 0 }}
              animate={{ opacity: 1, pathLength: 1 }}
              transition={{ duration: 0.45 }}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="ptr-arrowhead"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,0 L8,4 L0,8 Z" fill="#83D8C2" />
                </marker>
              </defs>
              <motion.path
                d="M 102 28 C 84 2, 36 2, 18 26"
                fill="none"
                stroke="#83D8C2"
                strokeWidth="2.2"
                strokeLinecap="round"
                markerEnd="url(#ptr-arrowhead)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
              />
            </motion.svg>
          ) : null}

          {currentStep.cells.map((cell) => (
            <div
              key={cell.id}
              className="flex flex-col items-center gap-2 font-code"
            >
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                {cell.name}
              </span>

              <motion.div
                layout
                key={`${cell.id}-${cell.value ?? 'empty'}`}
                initial={{ scale: 0.96, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className={[
                  'flex h-[62px] w-[112px] sm:w-[126px] items-center justify-center rounded-[14px] border-2 transition-colors duration-200',
                  getCellStyle(cell),
                ].join(' ')}
              >
                {cell.value !== null ? (
                  <span
                    className={[
                      'text-[18px] font-bold tracking-tight',
                      cell.highlight === 'mutated'
                        ? 'text-[var(--color-mint)]'
                        : 'text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {cell.value}
                  </span>
                ) : (
                  <span className="text-[12px] text-[var(--text-muted)]">
                    —
                  </span>
                )}
              </motion.div>

              <span className="text-[12px] text-[var(--text-secondary)]">
                {cell.address}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Step Arabic Caption */}
      <p
        aria-live="polite"
        className="min-h-[48px] text-[17px] font-medium leading-relaxed text-[var(--text-primary)]"
      >
        {currentStep.captionAr}
      </p>

      {/* Synchronized Code Snippet */}
      <CodeBlock
        code={animation.code}
        activeLine={currentStep.highlightLine}
        showCopy
      />

      {/* Segmented Step Progress */}
      <div
        className="grid gap-1.5 pt-1"
        style={{
          gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))`,
        }}
        role="tablist"
        aria-label="خطوات الأنيميشن"
      >
        {steps.map((step, idx) => {
          const isReached = idx <= stepIndex;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              aria-label={`الخطوة ${idx + 1}`}
              onClick={() => {
                setIsAutoPlaying(false);
                setStepIndex(idx);
              }}
              className={[
                'h-1.5 rounded-full transition-colors cursor-pointer',
                isReached ? 'bg-[var(--color-mint)]' : 'bg-[#253052]',
              ].join(' ')}
            />
          );
        })}
      </div>

      {/* Animation Controls Row (matching Reference 2) */}
      <div className="grid grid-cols-[1fr_1.6fr_1fr] gap-2.5 pt-1">
        <Button
          variant="outline"
          onClick={handleReplay}
          aria-label="إعادة التشغيل من البداية"
          title="إعادة التشغيل"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </Button>

        <Button variant="mint" onClick={handlePlayToggle}>
          <span className="inline-flex items-center gap-2">
            {isAutoPlaying ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>إيقاف</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>شغّل</span>
              </>
            )}
          </span>
        </Button>

        <Button variant="outline" onClick={handleNext}>
          {isAtEnd ? 'من الأول' : 'التالي'}
        </Button>
      </div>

      {/* Previous Step subtle helper */}
      <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
        <button
          type="button"
          onClick={handlePrev}
          disabled={stepIndex === 0}
          className="hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          الخطوة السابقة
        </button>
        <span className="tabular-nums">
          خطوة {stepIndex + 1} من {totalSteps}
        </span>
      </div>
    </div>
  );
}
