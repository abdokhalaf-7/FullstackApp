import Editor from '@monaco-editor/react';
import { AlertCircle, Play, RotateCcw, Terminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiRequest, ApiClientError } from '../../lib/apiClient';

interface ExecutionResult {
  status:
    | 'queued'
    | 'running'
    | 'accepted'
    | 'wrong_answer'
    | 'compile_error'
    | 'runtime_error'
    | 'time_limit';
  stdout: string;
  stderr: string;
  compileOutput: string;
  executionTimeMs: number;
  memoryKb: number;
  isMock: boolean;
  standard: string;
  providerLabel: string;
}

const DEFAULT_CODE = `#include <iostream>
using namespace std;

int main() {
    int x = 5;
    int* p = &x;
    *p = 9;
    cout << x;
    return 0;
}`;

const STATUS_BADGE: Record<
  ExecutionResult['status'],
  { label: string; classes: string }
> = {
  queued: {
    label: 'في الانتظار',
    classes: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
  },
  running: {
    label: 'قيد التشغيل',
    classes: 'bg-[var(--color-blue)] text-white',
  },
  accepted: {
    label: 'تم التنفيذ بنجاح (Accepted)',
    classes: 'bg-[var(--color-mint-soft)] text-[var(--color-mint)]',
  },
  wrong_answer: {
    label: 'مخرجات غير مطابقة',
    classes: 'bg-[#E9BE72]/20 text-[var(--color-warning)]',
  },
  compile_error: {
    label: 'خطأ ترجمة (Compile Error)',
    classes: 'bg-[#F07883]/15 text-[var(--color-error)]',
  },
  runtime_error: {
    label: 'خطأ أثناء التشغيل (Runtime Error)',
    classes: 'bg-[#F07883]/15 text-[var(--color-error)]',
  },
  time_limit: {
    label: 'تجاوز الحد الزمني (Time Limit)',
    classes: 'bg-[#E9BE72]/20 text-[var(--color-warning)]',
  },
};

export function PlaygroundPage() {
  const location = useLocation();
  const navState = location.state as {
    starterCode?: string;
    lessonId?: string;
    lessonTitle?: string;
  } | null;

  const initialCode = navState?.starterCode || DEFAULT_CODE;

  const [code, setCode] = useState(initialCode);
  const [stdin, setStdin] = useState('');
  const [runnerMode, setRunnerMode] = useState<'judge0' | 'mock'>('mock');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ mode: 'judge0' | 'mock' }>('/code/status')
      .then((data) => setRunnerMode(data.mode))
      .catch(() => {});
  }, []);

  const handleRun = async () => {
    setIsRunning(true);
    setErrorMessage(null);
    try {
      const data = await apiRequest<{ result: ExecutionResult }>(
        '/code/execute',
        {
          method: 'POST',
          body: {
            sourceCode: code,
            stdin,
            lessonId: navState?.lessonId,
          },
        },
      );
      setResult(data.result);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'تعذر تشغيل الكود حالياً',
      );
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-[var(--color-mint)]">
            {navState?.lessonTitle
              ? `تطبيق عملي: ${navState.lessonTitle}`
              : 'مختبر كتابة وتشغيل الأكواد'}
          </p>
          <h1 className="text-[26px] font-bold text-[var(--text-primary)]">
            C++ Playground
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-[12px] font-code text-[var(--text-primary)]">
            C++17
          </span>
          <span
            className={[
              'rounded-full px-3 py-1 text-[12px] font-semibold',
              runnerMode === 'judge0'
                ? 'bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
                : 'bg-[#E9BE72]/20 text-[var(--color-warning)]',
            ].join(' ')}
          >
            {runnerMode === 'judge0' ? 'Judge0 Sandbox' : 'وضع المحاكاة (Mock)'}
          </span>
        </div>
      </header>

      {runnerMode === 'mock' ? (
        <Card
          variant="elevated"
          className="p-3.5 border-[var(--color-warning)]/40 flex items-start gap-2.5 text-[13px] text-[var(--color-warning)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            التشغيل يعمل حالياً عبر محاكي التطوير (Mock Mode) لأن بيانات Judge0 غير مضافة في الخادم. لتشغيل مترجم C++ حقيقي، أضف{' '}
            <code className="ltr-inline px-1">JUDGE0_API_URL</code> و{' '}
            <code className="ltr-inline px-1">JUDGE0_API_KEY</code> في{' '}
            <code className="ltr-inline px-1">server/.env</code>.
          </span>
        </Card>
      ) : null}

      {/* Monaco Editor (strictly LTR) */}
      <Card variant="surface" className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-card)] px-4 py-2.5">
          <span className="inline-flex items-center gap-2 text-[13px] font-code text-[var(--text-secondary)]">
            <Terminal className="h-4 w-4 text-[var(--color-mint)]" />
            <span>main.cpp</span>
          </span>

          <button
            type="button"
            onClick={() => setCode(initialCode)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة الكود</span>
          </button>
        </div>

        <div dir="ltr" className="h-[320px] sm:h-[360px] w-full">
          <Editor
            height="100%"
            defaultLanguage="cpp"
            theme="vs-dark"
            value={code}
            onChange={(val) => setCode(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 15,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
            }}
          />
        </div>
      </Card>

      {/* Stdin & Run */}
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end">
        <div className="space-y-1.5">
          <label
            htmlFor="cpp-stdin"
            className="block text-[13px] font-medium text-[var(--text-secondary)]"
          >
            المدخلات القياسية (<span className="ltr-inline">stdin / cin</span>)
          </label>
          <textarea
            id="cpp-stdin"
            dir="ltr"
            rows={2}
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="مثال: 10 20"
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 font-code text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <Button
          variant="mint"
          isLoading={isRunning}
          onClick={() => void handleRun()}
          className="sm:min-w-[160px]"
        >
          <span className="inline-flex items-center gap-2">
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>تشغيل الكود</span>
          </span>
        </Button>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--color-error)]/50 bg-[#F07883]/10 px-4 py-3 text-[14px] text-[var(--color-error)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Execution Output */}
      {result ? (
        <Card variant="surface" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={[
                'rounded-full px-3 py-1 text-[12px] font-semibold',
                STATUS_BADGE[result.status].classes,
              ].join(' ')}
            >
              {STATUS_BADGE[result.status].label}
            </span>

            <div className="flex items-center gap-3 text-[12px] text-[var(--text-secondary)] font-code">
              <span>{result.providerLabel}</span>
              <span>{result.executionTimeMs} ms</span>
              <span>{result.memoryKb} KB</span>
            </div>
          </div>

          {result.compileOutput ? (
            <div className="space-y-1">
              <p className="text-[12px] font-semibold text-[var(--color-error)]">
                Compile Output
              </p>
              <pre
                dir="ltr"
                className="overflow-x-auto rounded-xl bg-[#1A1320] border border-[var(--color-error)]/30 p-3 font-code text-[13px] text-[var(--color-error)]"
              >
                {result.compileOutput}
              </pre>
            </div>
          ) : null}

          {result.stderr ? (
            <div className="space-y-1">
              <p className="text-[12px] font-semibold text-[var(--color-error)]">
                Standard Error (stderr)
              </p>
              <pre
                dir="ltr"
                className="overflow-x-auto rounded-xl bg-[#1A1320] border border-[var(--color-error)]/30 p-3 font-code text-[13px] text-[var(--color-error)]"
              >
                {result.stderr}
              </pre>
            </div>
          ) : null}

          <div className="space-y-1">
            <p className="text-[12px] font-semibold text-[var(--color-mint)]">
              Standard Output (stdout)
            </p>
            <pre
              dir="ltr"
              className="min-h-[56px] overflow-x-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 font-code text-[14px] text-[var(--text-primary)]"
            >
              {result.stdout || '(لا توجد مخرجات)'}
            </pre>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
