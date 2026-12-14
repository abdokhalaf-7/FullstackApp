import { env } from '../../config/env.js';
import type { PracticeTestCaseData } from '../../models/LessonContent.js';
import { executeCppCode } from './judge0.service.js';

export interface FunctionTestCaseResult {
  testId: string;
  descriptionAr: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput?: string;
  isHidden: boolean;
}

export interface FunctionGradingResult {
  passed: boolean;
  passedTests: number;
  totalTests: number;
  isMock: boolean;
  providerLabel: string;
  mockDisclaimerAr: string | null;
  status:
    | 'accepted'
    | 'wrong_answer'
    | 'compile_error'
    | 'runtime_error'
    | 'time_limit';
  compileOutput: string;
  stderr: string;
  results: FunctionTestCaseResult[];
}

function normalizeOutput(value: string): string {
  return value.replace(/\r\n/g, '\n').trim();
}

function stripMainIncludes(code: string): string {
  return code
    .replace(/^\s*#include\s*<[^>]+>\s*$/gm, '')
    .replace(/^\s*using\s+namespace\s+std\s*;\s*$/gm, '')
    .trim();
}

function evaluateMockFunctionSubmission(
  studentCode: string,
  functionSignature: string | undefined,
  testCases: PracticeTestCaseData[],
): FunctionGradingResult {
  const trimmed = studentCode.trim();
  const openBraces = (trimmed.match(/\{/g) ?? []).length;
  const closeBraces = (trimmed.match(/\}/g) ?? []).length;

  if (!trimmed || openBraces === 0 || openBraces !== closeBraces) {
    return {
      passed: false,
      passedTests: 0,
      totalTests: testCases.length,
      isMock: true,
      providerLabel: 'Mock Sandbox (Dev Mode)',
      mockDisclaimerAr:
        'تنفيذ تجريبي في وضع المحاكاة (Mock Mode): لا يتم ترجمة الكود بمترجم C++ حقيقي بدون تفعيل Judge0.',
      status: 'compile_error',
      compileOutput:
        "[MOCK COMPILER] error: unbalanced '{' / '}' or empty function body.",
      stderr: '',
      results: testCases.map((tc) => ({
        testId: tc.id,
        descriptionAr: tc.descriptionAr,
        passed: false,
        actualOutput: 'خطأ في بناء الدالة (Mock)',
        expectedOutput: tc.isHidden ? undefined : tc.expectedStdout,
        isHidden: tc.isHidden,
      })),
    };
  }

  if (/\bint\s+main\s*\(/.test(trimmed)) {
    return {
      passed: false,
      passedTests: 0,
      totalTests: testCases.length,
      isMock: true,
      providerLabel: 'Mock Sandbox (Dev Mode)',
      mockDisclaimerAr:
        'تنفيذ تجريبي في وضع المحاكاة (Mock Mode): لا يتم ترجمة الكود بمترجم C++ حقيقي بدون تفعيل Judge0.',
      status: 'compile_error',
      compileOutput:
        '[MOCK COMPILER] error: اكتب الدالة المطلوبة فقط بدون إعادة تعريف int main().',
      stderr: '',
      results: [],
    };
  }

  const requiresReturn =
    functionSignature && !functionSignature.trim().startsWith('void');
  const bodyLines = trimmed
    .split('\n')
    .map((l) => l.replace(/\/\/.*$/, '').trim())
    .filter((l) => l.length > 0 && l !== '{' && l !== '}');

  // Must have at least 2 meaningful tokens/lines beyond signature & trivial stub
  const hasReturnStmt = /\breturn\b[^;]*;/.test(trimmed);
  const hasCoutStmt = /\bcout\s*<</.test(trimmed);
  const hasSwapLogic =
    functionSignature?.includes('&') ? /temp|=/.test(trimmed) : true;

  const isSyntaxViable =
    bodyLines.length >= 2 &&
    hasSwapLogic &&
    (requiresReturn ? hasReturnStmt : hasCoutStmt || bodyLines.length >= 3);

  const results: FunctionTestCaseResult[] = testCases.map((tc) => ({
    testId: tc.id,
    descriptionAr: tc.descriptionAr,
    passed: Boolean(isSyntaxViable),
    actualOutput: tc.isHidden
      ? isSyntaxViable
        ? 'تم التحقق المبدئي (Mock)'
        : 'لم تجتز الفحص المبدئي (Mock)'
      : isSyntaxViable
        ? `[Mock Passed] ${tc.expectedStdout}`
        : '[Mock Failed] الدالة غير مكتملة بعد',
    expectedOutput: tc.isHidden ? undefined : tc.expectedStdout,
    isHidden: tc.isHidden,
  }));

  const passedTests = results.filter((r) => r.passed).length;

  return {
    passed: isSyntaxViable && passedTests === testCases.length,
    passedTests,
    totalTests: testCases.length,
    isMock: true,
    providerLabel: 'Mock Sandbox (Dev Mode)',
    mockDisclaimerAr:
      'تنفيذ تجريبي في وضع المحاكاة (Mock Mode): يتم فحص بنية الدالة ومنطقها مبدئياً فقط، ولتشغيل الاختبارات بمترجم C++17 فعلي يلزم إعداد Judge0.',
    status: isSyntaxViable ? 'accepted' : 'wrong_answer',
    compileOutput: '',
    stderr: '',
    results,
  };
}

export async function gradeFunctionSubmission(params: {
  studentCode: string;
  functionSignature?: string;
  testCases: PracticeTestCaseData[];
}): Promise<FunctionGradingResult> {
  const { studentCode, functionSignature, testCases } = params;

  if (!env.isJudge0Configured || !env.JUDGE0_API_URL || !env.JUDGE0_API_KEY) {
    return evaluateMockFunctionSubmission(
      studentCode,
      functionSignature,
      testCases,
    );
  }

  if (/\bint\s+main\s*\(/.test(studentCode)) {
    return {
      passed: false,
      passedTests: 0,
      totalTests: testCases.length,
      isMock: false,
      providerLabel: 'Judge0 Sandbox',
      mockDisclaimerAr: null,
      status: 'compile_error',
      compileOutput:
        'error: اكتب الدالة المطلوبة فقط بدون تعريف دالة int main() لأن منصة الاختبار تضيف main تلقائياً.',
      stderr: '',
      results: [],
    };
  }

  const sanitizedFunctionCode = stripMainIncludes(studentCode);
  const results: FunctionTestCaseResult[] = [];
  let compileOutput = '';
  let stderr = '';
  let overallStatus: FunctionGradingResult['status'] = 'accepted';

  for (const tc of testCases) {
    const fullSource = tc.harnessCode.replace(
      '{{STUDENT_CODE}}',
      sanitizedFunctionCode,
    );
    const exec = await executeCppCode(fullSource, '');

    if (exec.status === 'compile_error') {
      compileOutput = exec.compileOutput;
      overallStatus = 'compile_error';
      results.push({
        testId: tc.id,
        descriptionAr: tc.descriptionAr,
        passed: false,
        actualOutput: 'خطأ ترجمة (Compile Error)',
        expectedOutput: tc.isHidden ? undefined : tc.expectedStdout,
        isHidden: tc.isHidden,
      });
      break;
    }

    if (exec.status === 'time_limit' || exec.status === 'runtime_error') {
      stderr = exec.stderr;
      overallStatus = exec.status;
      results.push({
        testId: tc.id,
        descriptionAr: tc.descriptionAr,
        passed: false,
        actualOutput: exec.status === 'time_limit' ? 'انتهى الوقت المسموح' : 'خطأ تشغيل',
        expectedOutput: tc.isHidden ? undefined : tc.expectedStdout,
        isHidden: tc.isHidden,
      });
      continue;
    }

    const actual = normalizeOutput(exec.stdout);
    const expected = normalizeOutput(tc.expectedStdout);
    const passed = actual === expected;
    if (!passed && overallStatus === 'accepted') {
      overallStatus = 'wrong_answer';
    }

    results.push({
      testId: tc.id,
      descriptionAr: tc.descriptionAr,
      passed,
      actualOutput: tc.isHidden
        ? passed
          ? 'تم اجتياز الحالة المخفية بنجاح'
          : 'المخرج لا يطابق الحالة المخفية'
        : actual,
      expectedOutput: tc.isHidden ? undefined : expected,
      isHidden: tc.isHidden,
    });
  }

  const passedTests = results.filter((r) => r.passed).length;
  const allPassed =
    overallStatus === 'accepted' &&
    results.length === testCases.length &&
    passedTests === testCases.length;

  return {
    passed: allPassed,
    passedTests,
    totalTests: testCases.length,
    isMock: false,
    providerLabel: 'Judge0 Sandbox',
    mockDisclaimerAr: null,
    status: overallStatus,
    compileOutput,
    stderr,
    results,
  };
}
