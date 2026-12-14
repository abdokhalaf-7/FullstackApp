import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface CodeBlockProps {
  code: string;
  activeLine?: number | null;
  showCopy?: boolean;
  showLineNumbers?: boolean;
  className?: string;
}

const CPP_KEYWORDS = new Set([
  'int',
  'double',
  'float',
  'char',
  'bool',
  'void',
  'const',
  'return',
  'if',
  'else',
  'for',
  'while',
  'nullptr',
  'struct',
  'class',
  'public',
  'private',
  'cout',
  'cin',
  'endl',
]);

function highlightLine(line: string): ReactNode[] {
  const commentIndex = line.indexOf('//');
  const codePart = commentIndex >= 0 ? line.slice(0, commentIndex) : line;
  const commentPart = commentIndex >= 0 ? line.slice(commentIndex) : '';

  const tokenRegex =
    /("(?:\\.|[^"])*"|\b\d+\b|\b[A-Za-z_]\w*\b|<<|>>|[&*=;+()-])/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyCounter = 0;

  for (const match of codePart.matchAll(tokenRegex)) {
    const matchText = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      nodes.push(codePart.slice(lastIndex, index));
    }

    let colorClass = 'text-[#E6ECF8]';
    if (matchText.startsWith('"')) {
      colorClass = 'text-[#E9BE72]';
    } else if (/^\d+$/.test(matchText)) {
      colorClass = 'text-[#83D8C2]';
    } else if (CPP_KEYWORDS.has(matchText)) {
      colorClass = 'text-[#93B4FF]';
    } else if (/^[&*=<>+-]+$/.test(matchText)) {
      colorClass = 'text-[#83D8C2]';
    }

    nodes.push(
      <span key={`tok-${keyCounter++}`} className={colorClass}>
        {matchText}
      </span>,
    );
    lastIndex = index + matchText.length;
  }

  if (lastIndex < codePart.length) {
    nodes.push(codePart.slice(lastIndex));
  }

  if (commentPart) {
    nodes.push(
      <span key="comment" className="text-[#6F7C9C] italic">
        {commentPart}
      </span>,
    );
  }

  return nodes.length > 0 ? nodes : [' '];
}

export function CodeBlock({
  code,
  activeLine = null,
  showCopy = true,
  showLineNumbers = false,
  className = '',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      dir="ltr"
      className={[
        'relative rounded-[20px] bg-[var(--bg-card)] border border-[var(--border-card)] p-4 sm:p-5 text-left font-code',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showCopy ? (
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="نسخ الكود"
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 px-2.5 py-1.5 text-[12px] font-sans text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--color-mint)]" />
              <span className="text-[var(--color-mint)]">تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>نسخ</span>
            </>
          )}
        </button>
      ) : null}

      <pre className="m-0 overflow-x-auto text-[15px] sm:text-[16px] leading-[1.75] pr-14">
        <code>
          {lines.map((line, index) => {
            const isActive = activeLine === index;
            return (
              <div
                key={`line-${index}`}
                className={[
                  'rounded-lg px-2 -mx-2 transition-colors duration-200',
                  isActive
                    ? 'bg-[var(--color-mint-soft)] ring-1 ring-[var(--color-mint)]/35'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {showLineNumbers ? (
                  <span className="mr-3 inline-block w-4 select-none text-right text-[12px] text-[var(--text-muted)]">
                    {index + 1}
                  </span>
                ) : null}
                {highlightLine(line)}
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
