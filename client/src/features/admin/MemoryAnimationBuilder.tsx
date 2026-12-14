import {
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type {
  AnimationStep,
  MemoryAnimationBlock,
  MemoryCellState,
} from '../../types/learning';
import { MemoryAnimationPlayer } from '../lessons/MemoryAnimationPlayer';

const DEFAULT_ANIMATION_TEMPLATE: MemoryAnimationBlock = {
  id: `anim-${Date.now()}`,
  type: 'memory_visualization',
  title: 'Memory Visualization',
  code: 'int x = 5;\nint* p = &x;\n*p = 9;',
  steps: [
    {
      id: 'step-0',
      captionAr: 'الخطوة الأولى: تهيئة المتغير x في الذاكرة.',
      highlightLine: 0,
      cells: [
        {
          id: 'cell-x',
          name: 'x',
          address: '0x10',
          value: '5',
          type: 'value',
          highlight: 'active',
        },
      ],
    },
  ],
};

export function MemoryAnimationBuilder({
  animations,
  onChange,
}: {
  animations: MemoryAnimationBlock[];
  onChange: (next: MemoryAnimationBlock[]) => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showPreview, setShowPreview] = useState(true);
  const [advancedJsonMode, setAdvancedJsonMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState(() =>
    JSON.stringify(animations, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);

  const activeBlock = animations[selectedIndex] ?? null;

  const updateBlock = (patch: Partial<MemoryAnimationBlock>) => {
    if (!activeBlock) return;
    const next = animations.map((b, i) =>
      i === selectedIndex ? { ...b, ...patch } : b,
    );
    onChange(next);
    setRawJsonText(JSON.stringify(next, null, 2));
  };

  const addBlock = () => {
    const fresh: MemoryAnimationBlock = {
      ...DEFAULT_ANIMATION_TEMPLATE,
      id: `anim-${Date.now()}`,
    };
    const next = [...animations, fresh];
    onChange(next);
    setSelectedIndex(next.length - 1);
    setRawJsonText(JSON.stringify(next, null, 2));
  };

  const removeBlock = (idx: number) => {
    const next = animations.filter((_, i) => i !== idx);
    onChange(next);
    setSelectedIndex(Math.max(0, Math.min(selectedIndex, next.length - 1)));
    setRawJsonText(JSON.stringify(next, null, 2));
  };

  const updateStep = (stepIdx: number, patch: Partial<AnimationStep>) => {
    if (!activeBlock) return;
    const nextSteps = activeBlock.steps.map((s, i) =>
      i === stepIdx ? { ...s, ...patch } : s,
    );
    updateBlock({ steps: nextSteps });
  };

  const addStep = () => {
    if (!activeBlock) return;
    const prevCells =
      activeBlock.steps[activeBlock.steps.length - 1]?.cells ?? [];
    const nextStep: AnimationStep = {
      id: `step-${Date.now()}`,
      captionAr: `الخطوة ${activeBlock.steps.length + 1}: وصف التغيير في الذاكرة`,
      highlightLine: null,
      cells: prevCells.map((c) => ({ ...c })),
    };
    updateBlock({ steps: [...activeBlock.steps, nextStep] });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    if (!activeBlock) return;
    const target = idx + dir;
    if (target < 0 || target >= activeBlock.steps.length) return;
    const nextSteps = [...activeBlock.steps];
    [nextSteps[idx], nextSteps[target]] = [nextSteps[target], nextSteps[idx]];
    updateBlock({ steps: nextSteps });
  };

  const removeStep = (idx: number) => {
    if (!activeBlock || activeBlock.steps.length <= 1) return;
    updateBlock({ steps: activeBlock.steps.filter((_, i) => i !== idx) });
  };

  const updateCell = (
    stepIdx: number,
    cellIdx: number,
    patch: Partial<MemoryCellState>,
  ) => {
    if (!activeBlock) return;
    const step = activeBlock.steps[stepIdx];
    const nextCells = step.cells.map((c, i) =>
      i === cellIdx ? { ...c, ...patch } : c,
    );
    updateStep(stepIdx, { cells: nextCells });
  };

  const addCell = (stepIdx: number) => {
    if (!activeBlock) return;
    const step = activeBlock.steps[stepIdx];
    const nextCell: MemoryCellState = {
      id: `cell-${Date.now()}`,
      name: `var${step.cells.length + 1}`,
      address: `0x${(16 + step.cells.length * 4).toString(16)}`,
      value: '0',
      type: 'value',
      highlight: 'active',
    };
    updateStep(stepIdx, { cells: [...step.cells, nextCell] });
  };

  const removeCell = (stepIdx: number, cellIdx: number) => {
    if (!activeBlock) return;
    const step = activeBlock.steps[stepIdx];
    updateStep(stepIdx, {
      cells: step.cells.filter((_, i) => i !== cellIdx),
    });
  };

  const applyRawJson = () => {
    try {
      const parsed = JSON.parse(rawJsonText) as MemoryAnimationBlock[];
      if (!Array.isArray(parsed)) {
        setJsonError('يجب أن يكون النص مصفوفة JSON صالحة');
        return;
      }
      setJsonError(null);
      onChange(parsed);
    } catch {
      setJsonError('تنسيق JSON غير صالح — راجع الأقواس والفواصل');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="mint"
            onClick={addBlock}
            className="min-h-[38px] py-1.5 px-3.5 text-[13px]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إضافة أنيميشن ذاكرة جديد</span>
            </span>
          </Button>
          {activeBlock ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPreview((p) => !p)}
              className="min-h-[38px] py-1.5 px-3 text-[13px]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-[var(--color-mint)]" aria-hidden="true" />
                <span>{showPreview ? 'إخفاء المعاينة' : 'معاينة حية'}</span>
              </span>
            </Button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => {
            if (!advancedJsonMode) {
              setRawJsonText(JSON.stringify(animations, null, 2));
              setJsonError(null);
            }
            setAdvancedJsonMode((p) => !p);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-white cursor-pointer"
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{advancedJsonMode ? 'العودة للمُنشئ المرئي' : 'وضع JSON المتقدم'}</span>
        </button>
      </div>

      {advancedJsonMode ? (
        <Card variant="surface" className="p-4 space-y-3">
          <label
            htmlFor="anim-raw-json"
            className="block text-[13px] font-semibold text-[var(--text-primary)]"
          >
            تحرير JSON المتقدم (اختياري)
          </label>
          <textarea
            id="anim-raw-json"
            dir="ltr"
            rows={12}
            value={rawJsonText}
            onChange={(e) => setRawJsonText(e.target.value)}
            className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[#070C1A] p-3 font-code text-[12px] text-[#E4ECFF]"
          />
          {jsonError ? (
            <p className="text-[12px] text-[var(--color-error)]">{jsonError}</p>
          ) : null}
          <Button
            type="button"
            variant="mint"
            onClick={applyRawJson}
            className="min-h-[38px] py-1.5 px-4 text-[13px]"
          >
            تطبيق JSON على المنشئ
          </Button>
        </Card>
      ) : animations.length === 0 ? (
        <Card variant="surface" className="p-6 text-center space-y-2">
          <Sparkles className="h-6 w-6 text-[var(--color-mint)] mx-auto" aria-hidden="true" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">
            لا توجد رسوم متحركة لهذا الدرس بعد
          </p>
          <p className="text-[13px] text-[var(--text-secondary)]">
            أضف أنيميشن ذاكرة مرئي بالضغط على "إضافة أنيميشن ذاكرة جديد" أعلاه بدون كتابة أي JSON.
          </p>
        </Card>
      ) : activeBlock ? (
        <div className="space-y-4">
          {/* Block Selector Tabs */}
          {animations.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {animations.map((anim, idx) => (
                <button
                  key={anim.id ?? idx}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={[
                    'rounded-xl px-3 py-1.5 text-[12px] font-semibold border cursor-pointer',
                    selectedIndex === idx
                      ? 'bg-[var(--color-blue)] border-[var(--color-mint)]/40 text-white'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
                  ].join(' ')}
                >
                  {anim.title || `أنيميشن ${idx + 1}`}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            {/* Guided Editor */}
            <Card variant="surface" className="p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[15px] font-bold text-[var(--text-primary)]">
                  إعدادات العرض والكود
                </h4>
                <button
                  type="button"
                  onClick={() => removeBlock(selectedIndex)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] text-[var(--color-error)] hover:bg-[#F07883]/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حذف هذا العرض</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="anim-title-input"
                    className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1"
                  >
                    عنوان البطاقة
                  </label>
                  <input
                    id="anim-title-input"
                    type="text"
                    value={activeBlock.title}
                    onChange={(e) => updateBlock({ title: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="anim-type-select"
                    className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1"
                  >
                    نوع التصور
                  </label>
                  <select
                    id="anim-type-select"
                    value={activeBlock.type}
                    onChange={(e) =>
                      updateBlock({
                        type: e.target.value as MemoryAnimationBlock['type'],
                      })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
                  >
                    <option value="memory_visualization">خلايا الذاكرة والمؤشرات</option>
                    <option value="step_flow">تتبع خطوات التنفيذ</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="anim-code-input"
                  className="block text-[12px] font-medium text-[var(--text-secondary)] mb-1"
                >
                  مقطع الكود المعروض (C++)
                </label>
                <textarea
                  id="anim-code-input"
                  dir="ltr"
                  rows={4}
                  value={activeBlock.code}
                  onChange={(e) => updateBlock({ code: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[#070C1A] p-3 font-code text-[12px] text-[#E4ECFF]"
                />
              </div>

              {/* Steps Builder */}
              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[var(--text-primary)]">
                    الخطوات ({activeBlock.steps.length})
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addStep}
                    className="min-h-[34px] py-1 px-3 text-[12px]"
                  >
                    + إضافة خطوة
                  </Button>
                </div>

                {activeBlock.steps.map((step, sIdx) => (
                  <div
                    key={step.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[var(--color-mint)]">
                        خطوة {sIdx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={sIdx === 0}
                          onClick={() => moveStep(sIdx, -1)}
                          aria-label="رفع الخطوة"
                          className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={sIdx === activeBlock.steps.length - 1}
                          onClick={() => moveStep(sIdx, 1)}
                          aria-label="خفض الخطوة"
                          className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={activeBlock.steps.length <= 1}
                          onClick={() => removeStep(sIdx)}
                          aria-label="حذف الخطوة"
                          className="rounded-lg p-1 text-[var(--color-error)] hover:bg-[#F07883]/15 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-[1fr_110px]">
                      <input
                        type="text"
                        aria-label={`وصف الخطوة ${sIdx + 1}`}
                        placeholder="الشرح العربي لهذه الخطوة..."
                        value={step.captionAr}
                        onChange={(e) =>
                          updateStep(sIdx, { captionAr: e.target.value })
                        }
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-[13px] text-[var(--text-primary)]"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="رقم السطر (0..)"
                        aria-label={`سطر التمييز للخطوة ${sIdx + 1}`}
                        value={step.highlightLine ?? ''}
                        onChange={(e) =>
                          updateStep(sIdx, {
                            highlightLine:
                              e.target.value === ''
                                ? null
                                : Number(e.target.value),
                          })
                        }
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[12px] text-[var(--text-primary)]"
                      />
                    </div>

                    {/* Memory Cells for this step */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          خلايا الذاكرة ({step.cells.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => addCell(sIdx)}
                          className="text-[11px] font-semibold text-[var(--color-mint)] hover:underline cursor-pointer"
                        >
                          + خلية ذاكرة
                        </button>
                      </div>

                      {step.cells.map((cell, cIdx) => (
                        <div
                          key={cell.id}
                          className="grid gap-1.5 sm:grid-cols-5 items-center rounded-xl bg-[var(--bg-card)] p-2 text-[12px]"
                        >
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="اسم المتغير"
                            value={cell.name}
                            onChange={(e) =>
                              updateCell(sIdx, cIdx, { name: e.target.value })
                            }
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-code text-[var(--text-primary)]"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="العنوان 0x10"
                            value={cell.address}
                            onChange={(e) =>
                              updateCell(sIdx, cIdx, { address: e.target.value })
                            }
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-code text-[var(--text-secondary)]"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            placeholder="القيمة (أو فارغ)"
                            value={cell.value ?? ''}
                            onChange={(e) =>
                              updateCell(sIdx, cIdx, {
                                value: e.target.value === '' ? null : e.target.value,
                              })
                            }
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-code text-[var(--color-mint)]"
                          />
                          <select
                            value={cell.highlight ?? 'none'}
                            onChange={(e) =>
                              updateCell(sIdx, cIdx, {
                                highlight: e.target.value as MemoryCellState['highlight'],
                              })
                            }
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[var(--text-primary)]"
                          >
                            <option value="none">عادي</option>
                            <option value="active">نشط (أزرق)</option>
                            <option value="mutated">متغيّر (نعناعي)</option>
                            <option value="target">هدف (ذهبي)</option>
                          </select>
                          <div className="flex items-center justify-between gap-1">
                            <select
                              value={cell.type}
                              onChange={(e) =>
                                updateCell(sIdx, cIdx, {
                                  type: e.target.value as 'value' | 'pointer',
                                })
                              }
                              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1 text-[var(--text-secondary)]"
                            >
                              <option value="value">قيمة</option>
                              <option value="pointer">مؤشر</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeCell(sIdx, cIdx)}
                              aria-label="حذف الخلية"
                              className="rounded-lg p-1 text-[var(--color-error)] hover:bg-[#F07883]/10 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Live Preview */}
            {showPreview ? (
              <div className="space-y-2 lg:sticky lg:top-6">
                <p className="text-[12px] font-semibold text-[var(--color-mint)]">
                  المعاينة الحية كما سيراها الطالب
                </p>
                <MemoryAnimationPlayer animation={activeBlock} />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
