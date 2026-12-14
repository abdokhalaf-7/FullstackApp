import { env } from '../../config/env.js';
import type { CodeExecutionStatus } from '../../models/ExerciseSubmission.js';

export interface CodeExecutionResult {
  status: CodeExecutionStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  executionTimeMs: number;
  memoryKb: number;
  isMock: boolean;
  standard: string;
  providerLabel: string;
}

const MAX_OUTPUT_CHARS = 32768;

function truncateOutput(text: string | null | undefined): string {
  if (!text) return '';
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n...[output truncated]`;
}

function mapJudge0Status(statusId?: number): CodeExecutionStatus {
  switch (statusId) {
    case 1:
      return 'queued';
    case 2:
      return 'running';
    case 3:
      return 'accepted';
    case 4:
      return 'wrong_answer';
    case 5:
      return 'time_limit';
    case 6:
      return 'compile_error';
    default:
      return 'runtime_error';
  }
}

/**
 * Deterministic mock C++ runner used ONLY when Judge0 credentials are not configured
 * or JUDGE0_MOCK_MODE=true. Never invokes local compilers, shell, or child_process.
 */
function runMockCppExecution(
  sourceCode: string,
  stdin: string,
): CodeExecutionResult {
  const trimmed = sourceCode.trim();
  const openBraces = (trimmed.match(/\{/g) ?? []).length;
  const closeBraces = (trimmed.match(/\}/g) ?? []).length;

  if (!trimmed.includes('main(') && !trimmed.includes('main (')) {
    return {
      status: 'compile_error',
      stdout: '',
      stderr: '',
      compileOutput:
        '[MOCK COMPILER] error: undefined reference to `main()\'\nHint: أضف دالة int main() { ... } لتشغيل البرنامج.',
      executionTimeMs: 12,
      memoryKb: 1024,
      isMock: true,
      standard: 'C++17',
      providerLabel: 'Mock Sandbox (Dev Mode)',
    };
  }

  if (openBraces !== closeBraces) {
    return {
      status: 'compile_error',
      stdout: '',
      stderr: '',
      compileOutput:
        "[MOCK COMPILER] error: expected '}' at end of input (unbalanced braces)",
      executionTimeMs: 10,
      memoryKb: 1024,
      isMock: true,
      standard: 'C++17',
      providerLabel: 'Mock Sandbox (Dev Mode)',
    };
  }

  // Evaluate simple numeric variable assignments & pointer dereferences for educational demos
  const vars = new Map<string, string>();
  const ptrTargets = new Map<string, string>();
  const lines = trimmed.split('\n');
  const outputLines: string[] = [];
  const stdinTokens = stdin.trim().split(/\s+/).filter(Boolean);
  let stdinCursor = 0;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\/\/.*$/, '').trim();
    if (!line) continue;

    // int x = 5;
    const varMatch = /^(?:int|double|float|long|auto)\s+([A-Za-z_]\w*)\s*=\s*([^;]+);$/.exec(
      line,
    );
    if (varMatch) {
      const [, name, expr] = varMatch;
      const val = expr.trim();
      vars.set(name, vars.get(val) ?? val);
      continue;
    }

    // int* p = &x;
    const ptrMatch = /^(?:int|double|float)\s*\*\s*([A-Za-z_]\w*)\s*=\s*&([A-Za-z_]\w*);$/.exec(
      line,
    );
    if (ptrMatch) {
      const [, ptrName, targetName] = ptrMatch;
      ptrTargets.set(ptrName, targetName);
      vars.set(ptrName, '0x10');
      continue;
    }

    // *p = 9;
    const derefAssign = /^\*([A-Za-z_]\w*)\s*=\s*([^;]+);$/.exec(line);
    if (derefAssign) {
      const [, ptrName, rhs] = derefAssign;
      const target = ptrTargets.get(ptrName);
      if (target) {
        vars.set(target, vars.get(rhs.trim()) ?? rhs.trim());
      }
      continue;
    }

    // cin >> x;
    const cinMatch = /^cin\s*>>\s*([A-Za-z_]\w*)\s*;$/.exec(line);
    if (cinMatch) {
      const [, name] = cinMatch;
      vars.set(name, stdinTokens[stdinCursor++] ?? '0');
      continue;
    }

    // cout << ... ;
    const coutMatch = /^(?:std::)?cout\s*<<\s*(.+);$/.exec(line);
    if (coutMatch) {
      const parts = coutMatch[1].split('<<').map((p) => p.trim());
      let lineOut = '';
      for (const part of parts) {
        if (part === 'endl' || part === 'std::endl' || part === '"\\n"') {
          lineOut += '\n';
        } else if (
          (part.startsWith('"') && part.endsWith('"')) ||
          (part.startsWith("'") && part.endsWith("'"))
        ) {
          lineOut += part.slice(1, -1);
        } else if (part.startsWith('*')) {
          const target = ptrTargets.get(part.slice(1).trim());
          lineOut += target ? (vars.get(target) ?? '0') : '0';
        } else if (vars.has(part)) {
          lineOut += vars.get(part) ?? '';
        } else {
          lineOut += part;
        }
      }
      outputLines.push(lineOut);
    }
  }

  const stdout =
    outputLines.length > 0
      ? outputLines.join('')
      : '(تم التنفيذ في وضع المحاكاة التجريبي بدون مخرجات طباعة)';

  return {
    status: 'accepted',
    stdout: truncateOutput(stdout),
    stderr: '',
    compileOutput: '',
    executionTimeMs: 18,
    memoryKb: 2048,
    isMock: true,
    standard: 'C++17',
    providerLabel: 'Mock Sandbox (Dev Mode)',
  };
}

function encodeBase64(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64');
}

function decodeBase64(value?: string | null): string | null {
  if (!value) return null;
  try {
    return Buffer.from(value, 'base64').toString('utf8');
  } catch {
    return value;
  }
}

interface Judge0SubmissionPayload {
  token?: string;
  status?: { id?: number };
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  time?: string | null;
  memory?: number | null;
}

export async function executeCppCode(
  sourceCode: string,
  stdin: string,
): Promise<CodeExecutionResult> {
  if (!env.isJudge0Configured || !env.JUDGE0_API_URL || !env.JUDGE0_API_KEY) {
    return runMockCppExecution(sourceCode, stdin);
  }

  const baseUrl = env.JUDGE0_API_URL.replace(/\/+$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (env.JUDGE0_API_HOST) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
    headers['X-RapidAPI-Host'] = env.JUDGE0_API_HOST;
  } else {
    headers['X-Auth-Token'] = env.JUDGE0_API_KEY;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(
      `${baseUrl}/submissions?base64_encoded=true&wait=true`,
      {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          language_id: env.CPP_LANGUAGE_ID,
          source_code: encodeBase64(sourceCode),
          stdin: encodeBase64(stdin),
          cpu_time_limit: 5,
          wall_time_limit: 10,
          memory_limit: 128000,
        }),
      },
    );

    if (response.status === 429) {
      throw new Error('تم تجاوز حد طلبات مترجم Judge0 مؤقتاً (Rate limit)');
    }
    if (!response.ok) {
      throw new Error(`Judge0 returned HTTP ${response.status}`);
    }

    let payload = (await response.json()) as Judge0SubmissionPayload;

    // Bounded polling when Judge0 returns In Queue (1) or Processing (2)
    let pollAttempt = 0;
    while (
      payload.token &&
      (payload.status?.id === 1 || payload.status?.id === 2) &&
      pollAttempt < 6
    ) {
      pollAttempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 600));
      const pollRes = await fetch(
        `${baseUrl}/submissions/${encodeURIComponent(payload.token)}?base64_encoded=true`,
        { method: 'GET', headers, signal: controller.signal },
      );
      if (!pollRes.ok) break;
      payload = (await pollRes.json()) as Judge0SubmissionPayload;
    }

    return {
      status: mapJudge0Status(payload.status?.id),
      stdout: truncateOutput(decodeBase64(payload.stdout)),
      stderr: truncateOutput(decodeBase64(payload.stderr)),
      compileOutput: truncateOutput(decodeBase64(payload.compile_output)),
      executionTimeMs: payload.time
        ? Math.round(Number(payload.time) * 1000)
        : 0,
      memoryKb: payload.memory ?? 0,
      isMock: false,
      standard: 'C++17',
      providerLabel: 'Judge0 Sandbox',
    };
  } finally {
    clearTimeout(timeout);
  }
}
