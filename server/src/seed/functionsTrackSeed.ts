import type {
  AnimationBlockData,
  LessonSectionData,
  PracticeExerciseData,
} from '../models/LessonContent.js';
import type { QuizQuestionData } from '../models/Quiz.js';

export interface FunctionsLessonSeed {
  title: string;
  shortTitle: string;
  slug: string;
  lessonNumber: number;
  order: number;
  estimatedDuration: number;
  contentTags: string;
  objectives: string[];
  requiredPracticeCount: number;
  starterCode: string;
  sections: LessonSectionData[];
  animationBlocks: AnimationBlockData[];
  practiceExercises: PracticeExerciseData[];
  quiz: {
    title: string;
    passingScore: number;
    questions: QuizQuestionData[];
  };
}

export interface FunctionsUnitSeed {
  trackSlug: string;
  order: number;
  title: string;
  slug: string;
  description: string;
  lessons: FunctionsLessonSeed[];
}

export const SEED_TRACKS = [
  {
    slug: 'cpp-core',
    titleEn: 'C++ Core Curriculum',
    titleAr: 'المسار الأساسي في C++',
    description:
      'المسار التأسيسي الشامل في لغة C++ من الأساسيات والعمليات والتحكم والحلقات حتى المؤشرات والبرمجة الكائنية وSTL.',
    order: 1,
    badgeColor: '#83D8C2',
    status: 'published' as const,
  },
  {
    slug: 'functions',
    titleEn: 'Functions Track',
    titleAr: 'مسار الدوال (Functions)',
    description:
      'مسار عملي متدرج يحول مسائل الأساسيات والحلقات المألوفة إلى دوال قابلة لإعادة الاستخدام، مروراً بالمعاملات والقيم المرجعة والمراجع وتكوين الدوال والاستدعاء الذاتي.',
    order: 2,
    badgeColor: '#30427F',
    status: 'published' as const,
  },
];

export const SWAP_MEMORY_ANIMATION: AnimationBlockData = {
  id: 'anim-swap-value-vs-ref',
  type: 'memory_visualization',
  title: 'Pass by Value vs Pass by Reference (Memory)',
  code: 'int a = 5, b = 9;\nswapByValue(a, b); // copies only\nswapByRef(a, b);   // aliases a & b',
  steps: [
    {
      id: 'swap-step-0',
      captionAr: 'الحالة الابتدائية في الذاكرة: المتغيران الأصليان a = 5 و b = 9 في نطاق main.',
      highlightLine: 0,
      cells: [
        { id: 'main-a', name: 'main::a', address: '0x20', value: '5', type: 'value', highlight: 'active' },
        { id: 'main-b', name: 'main::b', address: '0x24', value: '9', type: 'value', highlight: 'active' },
        { id: 'copy-x', name: 'param x', address: '0x40', value: null, type: 'value', highlight: 'none' },
      ],
    },
    {
      id: 'swap-step-1',
      captionAr: 'في Pass by Value: الدالة تنشئ نسخة منفصلة x = 5 في عنوان مختلف 0x40، وتبديل النسخ لا يمس main::a.',
      highlightLine: 1,
      cells: [
        { id: 'main-a', name: 'main::a', address: '0x20', value: '5', type: 'value', highlight: 'none' },
        { id: 'main-b', name: 'main::b', address: '0x24', value: '9', type: 'value', highlight: 'none' },
        { id: 'copy-x', name: 'param x (copy)', address: '0x40', value: '9 (swapped copy)', type: 'value', highlight: 'mutated' },
      ],
    },
    {
      id: 'swap-step-2',
      captionAr: 'في Pass by Reference (int& a, int& b): المعاملات تشير مباشرة لنفس عناوين main، فتتبدل القيم الأصلية فعلياً إلى 9 و 5.',
      highlightLine: 2,
      cells: [
        { id: 'main-a', name: 'main::a / ref&', address: '0x20', value: '9', type: 'value', highlight: 'mutated' },
        { id: 'main-b', name: 'main::b / ref&', address: '0x24', value: '5', type: 'value', highlight: 'mutated' },
        { id: 'copy-x', name: 'ref link', address: '0x20', value: '-> main::a', type: 'pointer', highlight: 'target', pointsToId: 'main-a' },
      ],
    },
  ],
};

export const RECURSION_STACK_ANIMATION: AnimationBlockData = {
  id: 'anim-factorial-callstack',
  type: 'memory_visualization',
  title: 'factorial(4) Call Stack Frames',
  code: 'int factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}',
  steps: [
    {
      id: 'rec-step-0',
      captionAr: 'النداء الأول يفتح إطار factorial(4) في الـ Stack وينتظر نتيجة factorial(3).',
      highlightLine: 2,
      cells: [
        { id: 'f4', name: 'factorial(4)', address: 'frame #1', value: '4 * wait(f(3))', type: 'value', highlight: 'active' },
        { id: 'f3', name: 'factorial(3)', address: 'frame #2', value: null, type: 'value', highlight: 'none' },
        { id: 'f2', name: 'factorial(2)', address: 'frame #3', value: null, type: 'value', highlight: 'none' },
        { id: 'f1', name: 'factorial(1)', address: 'frame #4', value: null, type: 'value', highlight: 'none' },
      ],
    },
    {
      id: 'rec-step-1',
      captionAr: 'يصل الاستدعاء إلى الحالة الأساسية (Base Case) عند n = 1 ويرجع القيمة 1 مباشرة بدون استدعاء إضافي.',
      highlightLine: 1,
      cells: [
        { id: 'f4', name: 'factorial(4)', address: 'frame #1', value: '4 * wait', type: 'value', highlight: 'none' },
        { id: 'f3', name: 'factorial(3)', address: 'frame #2', value: '3 * wait', type: 'value', highlight: 'none' },
        { id: 'f2', name: 'factorial(2)', address: 'frame #3', value: '2 * wait', type: 'value', highlight: 'none' },
        { id: 'f1', name: 'factorial(1)', address: 'frame #4', value: 'returns 1', type: 'value', highlight: 'target' },
      ],
    },
    {
      id: 'rec-step-2',
      captionAr: 'تبدأ الإطارات في الإغلاق والرجوع عكسياً: 2*1=2 ثم 3*2=6 ثم يرجع factorial(4) القيمة النهائية 24.',
      highlightLine: 2,
      cells: [
        { id: 'f4', name: 'factorial(4)', address: 'frame #1', value: '4 * 6 = 24', type: 'value', highlight: 'mutated' },
        { id: 'f3', name: 'factorial(3)', address: 'frame #2', value: '3 * 2 = 6', type: 'value', highlight: 'mutated' },
        { id: 'f2', name: 'factorial(2)', address: 'frame #3', value: '2 * 1 = 2', type: 'value', highlight: 'mutated' },
        { id: 'f1', name: 'factorial(1)', address: 'frame #4', value: '1', type: 'value', highlight: 'none' },
      ],
    },
  ],
};

export const SEED_FUNCTIONS_UNITS: FunctionsUnitSeed[] = [
  {
    trackSlug: 'functions',
    order: 9,
    title: 'الدوال: الأساسيات والنطاق',
    slug: 'fn-basics-and-scope',
    description:
      'تحويل العمليات الأساسية البسيطة إلى دوال void ودوال تستقبل معاملات وترجع قيماً مع فهم نطاق المتغيرات.',
    lessons: [
      {
        title: 'مقدمة في الدوال',
        shortTitle: 'مقدمة في الدوال',
        slug: 'fn-introduction-to-functions',
        lessonNumber: 57,
        order: 1,
        estimatedDuration: 8,
        contentTags: 'مفاهيم، أمثلة، تمارين',
        objectives: [
          'فهم سبب تقسيم الكود إلى دوال صغيرة قابلة لإعادة الاستخدام',
          'كتابة تعريف دالة void واستدعاؤها من main',
          'تحويل مهمة طباعة أو عملية حسابية بسيطة من Basics إلى دالة',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nvoid printBanner() {\n    cout << "Welcome to C++ Functions" << endl;\n}\n\nint main() {\n    printBanner();\n    return 0;\n}`,
        sections: [
          {
            id: 'fn-1-why',
            headingAr: 'ليه نحتاج الدوال (Functions)؟',
            bodyAr:
              'في مسار Basics كنا بنكتب كل الكود جوه main(). لو احتجنا نطبع رسالة ترحيب أو نحسب نفس العملية 5 مرات، تكرار الكود بيخلي البرنامج طويل وصعب تعديله. الدالة هي كتلة كود ليها اسم محدد تقدر تناديها من أي مكان مرة أو ألف مرة بدون ما تعيد كتابتها.',
            codeExample: {
              title: 'مثال: دالة void بدون معاملات',
              code: `void printLine() {\n    cout << "----------" << endl;\n}\n\nint main() {\n    printLine();\n    cout << "Score: 100" << endl;\n    printLine();\n    return 0;\n}`,
              standard: 'C++17',
            },
          },
          {
            id: 'fn-1-anatomy',
            headingAr: 'شكل تعريف الدالة واستدعاؤها',
            bodyAr:
              'كل دالة لها 3 عناصر: نوع القيمة الراجعة (هنا void يعني لا ترجع قيمة)، اسم الدالة (مثل printBanner)، وجسم الدالة بين { }. يجب تعريف الدالة أو التصريح بها (Declaration) قبل استدعائها في main().',
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn1-trace-1',
            titleEn: 'Trace Function Call Order',
            titleAr: 'تتبع ترتيب استدعاء الدوال',
            promptAr:
              'توقع المخرجات الدقيقة عند تشغيل هذا البرنامج ثم جرب التعديل البسيط عليه: دالة greet() تطبع سطراً وتُستدعى مرتين.',
            difficulty: 'trace',
            kind: 'trace',
            order: 1,
            starterCode: `#include <iostream>\nusing namespace std;\n\nvoid stepA() { cout << "A "; }\nvoid stepB() { cout << "B "; }\n\nint main() {\n    stepB();\n    stepA();\n    stepB();\n    return 0;\n}`,
            expectedStdout: 'B A B ',
            explanationAr:
              'البرنامج يبدأ دائماً من main(): ينادي stepB فيطبع "B "، ثم stepA فيطبع "A "، ثم stepB مرة ثانية فيطبع "B ".',
            sourceRef: {
              sourceTrack: 'Functions',
              sourceLesson: 'Lesson 1',
              sourceProblem: 'Tracing Call Execution Flow',
              adaptationType: 'supporting_trace',
            },
          },
          {
            id: 'fn1-fix-1',
            titleEn: 'Fix Declaration Before Call',
            titleAr: 'إصلاح خطأ تعريف الدالة قبل main',
            promptAr:
              'الكود التالي به دالة printRule() مكتوبة بعد main() دون Prototype مما يسبب خطأ ترجمة. أصلح الكود بطباعة "Rule 1" عند استدعاء printRule().',
            difficulty: 'fix_bug',
            kind: 'function_code',
            order: 2,
            functionSignature: 'void printRule()',
            starterCode: `void printRule() {\n    // اطبع كلمة Rule 1 متبوعة بسطر جديد\n    \n}`,
            expectedStdout: 'Rule 1\nRule 1\n',
            explanationAr:
              'عند كتابة void printRule() بشكل صحيح تطبع cout << "Rule 1\\n"; ويمكن استدعاؤها من main عدة مرات.',
            sampleCalls: [{ input: 'printRule(); printRule();', expected: 'Rule 1\\nRule 1' }],
            testCases: [
              {
                id: 'fn1-tc-1',
                descriptionAr: 'استدعاء printRule مرتين',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    printRule();\n    printRule();\n    return 0;\n}`,
                expectedStdout: 'Rule 1\nRule 1',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Lesson 1: Output & Structure',
              sourceProblem: 'Print Formatted Header',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn1-easy-2',
            titleEn: 'Say Ready Function',
            titleAr: 'كتابة دالة void بسيطة',
            promptAr:
              'اكتب دالة باسم showReady() لا تأخذ أي معاملات ونوع إرجاعها void، تطبع النص "Ready to code!" ثم سطر جديد.',
            difficulty: 'easy',
            kind: 'function_code',
            order: 3,
            functionSignature: 'void showReady()',
            starterCode: `void showReady() {\n    // اكتب كود الطباعة هنا\n}`,
            explanationAr: 'استخدم cout << "Ready to code!" << endl; داخل جسم الدالة.',
            sampleCalls: [{ input: 'showReady();', expected: 'Ready to code!' }],
            testCases: [
              {
                id: 'fn1-tc-2',
                descriptionAr: 'اختبار استدعاء showReady()',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    showReady();\n    return 0;\n}`,
                expectedStdout: 'Ready to code!',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Lesson 1: First Program',
              sourceProblem: 'Simple Output Greeting',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: مقدمة في الدوال',
          passingScore: 100,
          questions: [
            {
              id: 'fn1-gate-1',
              type: 'predict_output',
              badgeAr: 'سؤال البوابة',
              headingAr: 'تتبع تنفيذ الدوال',
              promptAr: 'ما ناتج تنفيذ الكود التالي؟',
              codeSnippet: `void ping() { cout << "1"; }\nint main() {\n    ping();\n    cout << "2";\n    ping();\n    return 0;\n}`,
              options: [
                { id: 'a', label: '121', isCodeOrValue: true },
                { id: 'b', label: '112', isCodeOrValue: true },
                { id: 'c', label: '211', isCodeOrValue: true },
              ],
              correctOptionId: 'a',
              isGateQuestion: true,
              relatedSectionId: 'fn-1-why',
              explanationAr: 'يتم استدعاء ping() أولاً (1) ثم طباعة 2 ثم ping() مجدداً (1) فيكون الناتج 121.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'المعاملات والمدخلات',
        shortTitle: 'المعاملات والمدخلات',
        slug: 'fn-parameters-and-arguments',
        lessonNumber: 58,
        order: 2,
        estimatedDuration: 10,
        contentTags: 'معاملات، مسائل Basics، أمثلة',
        objectives: [
          'التمييز بين المعامل (Parameter) والقيمة الممررة (Argument)',
          'تحويل مسائل Third Angle و Temperature Converter و Maximum of Two Numbers إلى دوال بمعاملات',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nvoid printMax(int a, int b) {\n    cout << (a > b ? a : b) << endl;\n}`,
        sections: [
          {
            id: 'fn-2-params',
            headingAr: 'تحويل مسائل Basics إلى عقود دوال (Function Contracts)',
            bodyAr:
              'بدل ما تقرأ أرقام بـ cin في كل مسألة، المعاملات (Parameters) تخلي الدالة تستقبل أي مدخلات مختلفة. مثلاً مسألة Third Angle في Basics كانت بتقرأ زاويتين وتطبع الثالثة؛ الآن نعرف عقد واضح: تأخذ زاويتين a و b كمعاملين وتحسب الثالثة 180 - (a + b).',
            codeExample: {
              title: 'مثال: حساب الزاوية الثالثة باستخدام دالة',
              code: `int thirdAngle(int a, int b) {\n    return 180 - (a + b);\n}\n\nint main() {\n    cout << thirdAngle(60, 70) << endl; // 50\n    cout << thirdAngle(45, 45) << endl; // 90\n    return 0;\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn2-trace-1',
            titleEn: 'Parameters Order Trace',
            titleAr: 'تتبع ترتيب تمرير المعاملات',
            promptAr: 'اكتب ناتج استدعاء calcDiff(10, 3) ثم calcDiff(3, 10) عندما تطبع الدالة a - b.',
            difficulty: 'trace',
            kind: 'trace',
            order: 1,
            starterCode: `#include <iostream>\nusing namespace std;\n\nvoid calcDiff(int a, int b) {\n    cout << (a - b) << " ";\n}\nint main() {\n    calcDiff(10, 3);\n    calcDiff(3, 10);\n    return 0;\n}`,
            expectedStdout: '7 -7 ',
            explanationAr: 'ترتيب المعاملات مهم: في الاستدعاء الأول a=10, b=3 فيطبع 7، وفي الثاني a=3, b=10 فيطبع -7.',
            sourceRef: {
              sourceTrack: 'Functions',
              sourceLesson: 'Lesson 2',
              sourceProblem: 'Argument Ordering Trace',
              adaptationType: 'supporting_trace',
            },
          },
          {
            id: 'fn2-feet-to-meters',
            titleEn: 'Feet to Meters Converter',
            titleAr: 'تحويل القدم إلى متر كدالة',
            promptAr:
              'من مسألة Feet to meters في مسار Basics: اكتب دالة double feetToMeters(double feet) تحوّل المسافة بالقدم إلى متر (1 foot = 0.305 meter).',
            difficulty: 'easy',
            kind: 'function_code',
            order: 2,
            functionSignature: 'double feetToMeters(double feet)',
            starterCode: `double feetToMeters(double feet) {\n    // أعد القيمة بالمتر (feet * 0.305)\n}`,
            explanationAr: 'اضرب feet في 0.305 وأعد الناتج من نوع double.',
            sampleCalls: [
              { input: 'feetToMeters(10)', expected: '3.05' },
              { input: 'feetToMeters(2)', expected: '0.61' },
            ],
            testCases: [
              {
                id: 'fn2-ft-1',
                descriptionAr: 'تحويل 10 قدم و 2 قدم',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << feetToMeters(10) << " " << feetToMeters(2);\n    return 0;\n}`,
                expectedStdout: '3.05 0.61',
                isHidden: false,
              },
              {
                id: 'fn2-ft-h1',
                descriptionAr: 'اختبار مخفي لقيمة عشريّة',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << feetToMeters(100);\n    return 0;\n}`,
                expectedStdout: '30.5',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics I',
              sourceProblem: 'Feet to meters',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn2-max-two',
            titleEn: 'Maximum of Two Numbers Function',
            titleAr: 'أكبر عدد من رقمين',
            promptAr:
              'من مسألة Maximum of two numbers في مسار Basics: اكتب دالة int maxOfTwo(int a, int b) ترجع القيمة الأكبر بين a و b.',
            difficulty: 'function',
            kind: 'function_code',
            order: 3,
            functionSignature: 'int maxOfTwo(int a, int b)',
            starterCode: `int maxOfTwo(int a, int b) {\n    // أعد الأكبر بين a و b\n}`,
            explanationAr: 'قارن باستخدام if (a >= b) return a; else return b;.',
            sampleCalls: [
              { input: 'maxOfTwo(4, 9)', expected: '9' },
              { input: 'maxOfTwo(-2, -8)', expected: '-2' },
            ],
            testCases: [
              {
                id: 'fn2-mx-1',
                descriptionAr: 'أرقام موجبة وسالبة ومتساوية',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << maxOfTwo(4, 9) << " " << maxOfTwo(-2, -8) << " " << maxOfTwo(5, 5);\n    return 0;\n}`,
                expectedStdout: '9 -2 5',
                isHidden: false,
              },
              {
                id: 'fn2-mx-h1',
                descriptionAr: 'أرقام حدية مخفية',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << maxOfTwo(0, -1) << " " << maxOfTwo(100, 99);\n    return 0;\n}`,
                expectedStdout: '0 100',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics II',
              sourceProblem: 'Maximum of two numbers',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: المعاملات والمدخلات',
          passingScore: 100,
          questions: [
            {
              id: 'fn2-gate-1',
              type: 'multiple_choice',
              badgeAr: 'سؤال البوابة',
              headingAr: 'تحويل درجة الحرارة Celsius إلى Fahrenheit',
              promptAr:
                'في مسألة Temperature converter من Basics، أي توقيع دالة هو الأنسب لتحويل درجة الحرارة بدقة عشرية؟',
              options: [
                { id: 'a', label: 'void toFahrenheit(int c)', isCodeOrValue: true },
                { id: 'b', label: 'double toFahrenheit(double c)', isCodeOrValue: true },
                { id: 'c', label: 'bool toFahrenheit(int c)', isCodeOrValue: true },
              ],
              correctOptionId: 'b',
              isGateQuestion: true,
              relatedSectionId: 'fn-2-params',
              explanationAr:
                'استخدام double للمعامل ونوع الإرجاع يحفظ الكسور الناتجة عن المعادلة (c * 9.0 / 5.0) + 32.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'الدالة بترجع إيه؟',
        shortTitle: 'قيم الإرجاع',
        slug: 'fn-return-values',
        lessonNumber: 59,
        order: 3,
        estimatedDuration: 10,
        contentTags: 'return، أنواع الإرجاع، تمارين',
        objectives: [
          'فهم الفرق الجوهري بين void printSum(int n) و int sum(int n)',
          'استخدام return لإرجاع int و double و bool',
          'إعادة استخدام القيمة المرجعة في معادلات أو شروط أخرى',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nint sumUpTo(int n) {\n    return n * (n + 1) / 2;\n}`,
        sections: [
          {
            id: 'fn-3-void-vs-return',
            headingAr: 'المقارنة الذهبية: void printSum(int n) مقابل int sum(int n)',
            bodyAr:
              'لو دالتك بتطبع المجموع بـ cout (يعني void)، المستدعي في main مايقدرش ياخد الرقم ويقسمه على n عشان يحسب المتوسط! أما لو الدالة نوعها int وبترجع النتيجة بـ return، فالمستدعي حر: يطبعها، يضربها، أو يمررها لدالة تانية.',
            codeExample: {
              title: 'مثال: إعادة استخدام int sum لحساب المتوسط',
              code: `int sumThree(int a, int b, int c) {\n    return a + b + c;\n}\n\ndouble averageThree(int a, int b, int c) {\n    return sumThree(a, b, c) / 3.0;\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn3-fix-bug',
            titleEn: 'Return vs Print Bug Fix',
            titleAr: 'إصلاح نسيان جملة return',
            promptAr:
              'المبرمج كتب دالة int square(int n) لكنه طبع النتيجة بدلاً من إرجاعها. أصلح الدالة لترجع مربع العدد.',
            difficulty: 'fix_bug',
            kind: 'function_code',
            order: 1,
            functionSignature: 'int square(int n)',
            starterCode: `int square(int n) {\n    int ans = n * n;\n    // أصلح السطر لإرجاع القيمة\n    return 0;\n}`,
            explanationAr: 'استبدل return 0; بـ return n * n;.',
            testCases: [
              {
                id: 'fn3-sq-1',
                descriptionAr: 'اختبار square(5) و square(-3)',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << square(5) << " " << square(-3);\n    return 0;\n}`,
                expectedStdout: '25 9',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Functions Transition',
              sourceProblem: 'void printSum vs int sum',
              adaptationType: 'supporting_trace',
            },
          },
          {
            id: 'fn3-is-factor',
            titleEn: 'Is Factor Function (bool)',
            titleAr: 'دالة فحص العامل bool isFactor',
            promptAr:
              'من مسألة Factor of في مسار Basics: اكتب دالة bool isFactor(int n, int f) ترجع true إذا كان f يقسم n بدون باقي (بشرط f != 0)، و false غير ذلك.',
            difficulty: 'function',
            kind: 'function_code',
            order: 2,
            functionSignature: 'bool isFactor(int n, int f)',
            starterCode: `bool isFactor(int n, int f) {\n    // تحقق أن f != 0 وأن باقي قسمة n على f يساوي 0\n}`,
            explanationAr: 'تحقق من if (f == 0) return false; ثم return n % f == 0;.',
            sampleCalls: [
              { input: 'isFactor(12, 3)', expected: 'true (1)' },
              { input: 'isFactor(12, 5)', expected: 'false (0)' },
            ],
            testCases: [
              {
                id: 'fn3-fac-1',
                descriptionAr: 'اختبار عوامل 12 والقسمة على صفر',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << isFactor(12, 3) << " " << isFactor(12, 5) << " " << isFactor(12, 0);\n    return 0;\n}`,
                expectedStdout: '1 0 0',
                isHidden: false,
              },
              {
                id: 'fn3-fac-h1',
                descriptionAr: 'اختبار مخفي',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << isFactor(100, 25) << " " << isFactor(7, 2);\n    return 0;\n}`,
                expectedStdout: '1 0',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics II',
              sourceProblem: 'Factor of',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: قيم الإرجاع',
          passingScore: 100,
          questions: [
            {
              id: 'fn3-gate-1',
              type: 'true_false',
              badgeAr: 'سؤال البوابة',
              headingAr: 'قابلية إعادة استخدام دالة void',
              promptAr:
                'صح أم خطأ: الدالة من نوع void التي تطبع المجموع عبر cout يمكن تمرير ناتجها مباشرة إلى عملية حسابية داخل main مثل int avg = printSum(10) / 10;.',
              options: [
                { id: 'true', label: 'صح' },
                { id: 'false', label: 'خطأ' },
              ],
              correctOptionId: 'false',
              isGateQuestion: true,
              relatedSectionId: 'fn-3-void-vs-return',
              explanationAr:
                'الدالة void لا ترجع أي قيمة، وبالتالي لا يمكن استخدام استدعائها داخل تعبير حسابي أو إسنادها لمتغير.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'نطاق المتغيرات',
        shortTitle: 'نطاق المتغيرات',
        slug: 'fn-scope-and-local-variables',
        lessonNumber: 60,
        order: 4,
        estimatedDuration: 9,
        contentTags: 'Scope، تتبع الأخطاء، تمارين',
        objectives: [
          'فهم المتغيرات المحلية (Local Variables) لكل دالة',
          'اكتشاف أخطاء التظليل (Shadowing) وإعادة التصريح بالخطأ',
          'التمييز بين تغيير نسخة محلية داخل دالة وبين تغيير متغير في main',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nint addBonus(int x) {\n    x = x + 10;\n    return x;\n}`,
        sections: [
          {
            id: 'fn-4-scope',
            headingAr: 'كل دالة لها غرفتها المغلقة (Local Scope)',
            bodyAr:
              'أي متغير تعرّفه داخل دالة — بما في ذلك المعاملات — يعيش فقط أثناء تشغيل تلك الدالة. لو عندك متغير اسمه sum في main ومتغير تاني اسمه sum في دالة أخرى، فهما متغيران مختلفان تماماً في الذاكرة! وأشهر خطأ في الحلقات والدوال هو إعادة كتابة int sum = ... داخل نطاق فرعي مما يظلل المتغير الأصلي.',
            codeExample: {
              title: 'مثال: خطأ التظليل (Shadowing Bug)',
              code: `int total = 100;\nfor (int i = 0; i < 3; i++) {\n    int total = i; // خطأ! أنشأ متغير محلي جديد بدل تعديل total الأصلي\n}\ncout << total; // يظل 100!`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn4-trace-shadow',
            titleEn: 'Trace Variable Scope & Shadowing',
            titleAr: 'تتبع النطاق والتظليل',
            promptAr: 'ما ناتج الطباعة النهائي من الدالة main بعد استدعاء bump(x)؟',
            difficulty: 'trace',
            kind: 'trace',
            order: 1,
            starterCode: `#include <iostream>\nusing namespace std;\n\nvoid bump(int x) {\n    x = x + 5;\n}\nint main() {\n    int x = 10;\n    bump(x);\n    cout << x << endl;\n    return 0;\n}`,
            expectedStdout: '10',
            explanationAr: 'المعامل x داخل bump هو متغير محلي منفصل يأخذ نسخة 10 ويصبح 15 ثم يُحذف، بينما x في main يظل 10.',
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Accumulator & Shadowing Mistakes',
              sourceProblem: 'Scope Shadowing Bug Trace',
              adaptationType: 'supporting_trace',
            },
          },
          {
            id: 'fn4-fix-accum',
            titleEn: 'Fix Accumulator Shadowing',
            titleAr: 'إصلاح خطأ التظليل في دالة الجمع',
            promptAr:
              'الدالة int sumRange(int n) يفترض أن تجمع الأعداد من 1 إلى n، لكن إعادة تعريف int sum داخل الـ loop تسبب إرجاع 0 دائماً. أصلح الكود.',
            difficulty: 'fix_bug',
            kind: 'function_code',
            order: 2,
            functionSignature: 'int sumRange(int n)',
            starterCode: `int sumRange(int n) {\n    int sum = 0;\n    for (int i = 1; i <= n; i++) {\n        int sum = sum + i; // أصلح هذا السطر\n    }\n    return sum;\n}`,
            explanationAr: 'احذف كلمة int من داخل الحلقة لتصبح sum = sum + i; حتى تتعدل نفس القيمة المحلية بالدالة.',
            testCases: [
              {
                id: 'fn4-acc-1',
                descriptionAr: 'مجموع الأعداد حتى 5 وحتى 1',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << sumRange(5) << " " << sumRange(1) << " " << sumRange(0);\n    return 0;\n}`,
                expectedStdout: '15 1 0',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Loops Accumulator Patterns',
              sourceProblem: 'Fix Loop Accumulator Scope',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: نطاق المتغيرات',
          passingScore: 100,
          questions: [
            {
              id: 'fn4-gate-1',
              type: 'predict_output',
              badgeAr: 'سؤال البوابة',
              headingAr: 'فهم المتغيرات المحلية المستقلة',
              promptAr: 'ما ناتج تنفيذ البرنامج التالي؟',
              codeSnippet: `int helper() {\n    int k = 7;\n    return k * 2;\n}\nint main() {\n    int k = 3;\n    int res = helper();\n    cout << k << "-" << res;\n    return 0;\n}`,
              options: [
                { id: 'a', label: '3-14', isCodeOrValue: true },
                { id: 'b', label: '7-14', isCodeOrValue: true },
                { id: 'c', label: '14-14', isCodeOrValue: true },
              ],
              correctOptionId: 'a',
              isGateQuestion: true,
              relatedSectionId: 'fn-4-scope',
              explanationAr: 'المتغير k في helper محلي ولا يؤثر على المتغير k في main الذي تبقى قيمته 3.',
              points: 10,
              difficulty: 'medium',
              order: 1,
            },
          ],
        },
      },
    ],
  },
  {
    trackSlug: 'functions',
    order: 10,
    title: 'الدوال: المراجع والحلقات المتداخلة',
    slug: 'fn-references-and-loops',
    description:
      'التمرير بالمرجع (Pass by Reference)، وتحويل مسائل مسار الحلقات إلى دوال، وبناء دوال متعاونة لحل المسائل المركبة.',
    lessons: [
      {
        title: 'تمرير بالقيمة وبالمرجع',
        shortTitle: 'القيمة مقابل المرجع',
        slug: 'fn-pass-by-value-vs-reference',
        lessonNumber: 61,
        order: 1,
        estimatedDuration: 11,
        contentTags: 'أنيميشن، تمرير بالمرجع، Swap',
        objectives: [
          'ملاحظة فشل void swapByValue(int a, int b) في تغيير المتغيرات الأصلية',
          'استخدام void swap(int& a, int& b) لتعديل متغيرات المستدعي مباشرة',
          'اختيار متى نستخدم التمرير بالقيمة ومتى نستخدم المرجع (&)',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nvoid swapNumbers(int& a, int& b) {\n    int temp = a;\n    a = b;\n    b = temp;\n}`,
        sections: [
          {
            id: 'fn-5-swap',
            headingAr: 'تجربة Swap two numbers: لماذا تفشل النسخة؟',
            bodyAr:
              'من مسألة Swap two numbers في Basics: لو كتبنا void badSwap(int a, int b)، الدالة بتبدل نسختين داخليتين فقط وبعدها تُمحى من الذاكرة. الحل في C++ هو إضافة & بعد نوع المعامل: void swapValues(int& a, int& b) ليصبح المعامل اسماً مستعاراً (Alias) لنفس المكان في الذاكرة.',
            codeExample: {
              title: 'مثال: الفرق العملي بين القيمة والمرجع',
              code: `void badSwap(int a, int b) { int t = a; a = b; b = t; }\nvoid realSwap(int& a, int& b) { int t = a; a = b; b = t; }\n\nint main() {\n    int x = 5, y = 9;\n    badSwap(x, y);   // x=5, y=9\n    realSwap(x, y);  // x=9, y=5\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [SWAP_MEMORY_ANIMATION],
        practiceExercises: [
          {
            id: 'fn5-fix-swap',
            titleEn: 'Fix Swap with Reference Parameters',
            titleAr: 'إصلاح دالة Swap بإضافة المرجع &',
            promptAr:
              'من مسألة Swap two numbers: أصلح توقيع الدالة void swapInts(...) وجسمها لتبديل قيمتي x و y الفعليتين في main.',
            difficulty: 'fix_bug',
            kind: 'function_code',
            order: 1,
            functionSignature: 'void swapInts(int& a, int& b)',
            starterCode: `void swapInts(int a, int b) {\n    int temp = a;\n    a = b;\n    b = temp;\n}`,
            explanationAr: 'أضف علامة المرجع & لكل من المعاملين: void swapInts(int& a, int& b).',
            testCases: [
              {
                id: 'fn5-sw-1',
                descriptionAr: 'تبديل 10 و 25',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    int x = 10, y = 25;\n    swapInts(x, y);\n    cout << x << " " << y;\n    return 0;\n}`,
                expectedStdout: '25 10',
                isHidden: false,
              },
              {
                id: 'fn5-sw-h1',
                descriptionAr: 'تبديل أرقام سالبة مخفية',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    int a = -7, b = 3;\n    swapInts(a, b);\n    cout << a << " " << b;\n    return 0;\n}`,
                expectedStdout: '3 -7',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics I',
              sourceProblem: 'Swap two numbers',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn5-multi-return-ref',
            titleEn: 'Order Two Numbers via Reference',
            titleAr: 'ترتيب رقمين بالمرجع (الأصغر ثم الأكبر)',
            promptAr:
              'اكتب دالة void sortPair(int& low, int& high) تتأكد أن low يحتوي على الأصغر و high يحتوي على الأكبر بعد استدعائها.',
            difficulty: 'function',
            kind: 'function_code',
            order: 2,
            functionSignature: 'void sortPair(int& low, int& high)',
            starterCode: `void sortPair(int& low, int& high) {\n    // إذا كان low > high قم بتبديلهما\n}`,
            explanationAr: 'استخدم if (low > high) وقم بتبديل القيمتين عبر متغير مؤقت temp.',
            testCases: [
              {
                id: 'fn5-sp-1',
                descriptionAr: 'ترتيب زوجين معكوس ومرتب',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    int a = 9, b = 2, c = 3, d = 8;\n    sortPair(a, b); sortPair(c, d);\n    cout << a << " " << b << " | " << c << " " << d;\n    return 0;\n}`,
                expectedStdout: '2 9 | 3 8',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics II',
              sourceProblem: 'Minimum / Swap Extended',
              adaptationType: 'extended',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: تمرير بالقيمة وبالمرجع',
          passingScore: 100,
          questions: [
            {
              id: 'fn5-gate-1',
              type: 'predict_output',
              badgeAr: 'سؤال البوابة',
              headingAr: 'القيمة مقابل المرجع في الذاكرة',
              promptAr: 'ما ناتج الطباعة النهائي في main؟',
              codeSnippet: `void modify(int a, int& b) {\n    a += 10;\n    b += 10;\n}\nint main() {\n    int x = 5, y = 5;\n    modify(x, y);\n    cout << x << " " << y;\n    return 0;\n}`,
              options: [
                { id: 'a', label: '15 15', isCodeOrValue: true },
                { id: 'b', label: '5 15', isCodeOrValue: true },
                { id: 'c', label: '15 5', isCodeOrValue: true },
              ],
              correctOptionId: 'b',
              isGateQuestion: true,
              relatedSectionId: 'fn-5-swap',
              explanationAr: 'المعامل a ممرر بالقيمة فلا يتأثر x (يظل 5)، بينما b ممرر بالمرجع (&) فتزيد y إلى 15.',
              points: 10,
              difficulty: 'medium',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'نحول مسائل اللوب لدوال',
        shortTitle: 'مسائل اللوب كدوال',
        slug: 'fn-loops-to-functions',
        lessonNumber: 62,
        order: 2,
        estimatedDuration: 15,
        contentTags: 'Loops، دوال، مسائل PDF',
        objectives: [
          'تغليف حلقة while/for كاملة داخل دالة نظيفة تستقبل معامل وترجع نتيجة',
          'تحويل مسائل digitSum و countDigits و isPrime و isPalindrome و factorial إلى دوال قابلة للاستدعاء',
          'معالجة الحالات الحدية مثل n = 0 أو 1 أو الأعداد السالبة',
        ],
        requiredPracticeCount: 3,
        starterCode: `#include <iostream>\nusing namespace std;\n\nint digitSum(int x) {\n    if (x < 0) x = -x;\n    int sum = 0;\n    while (x > 0) {\n        sum += x % 10;\n        x /= 10;\n    }\n    return sum;\n}`,
        sections: [
          {
            id: 'fn-6-refactor',
            headingAr: 'الحلقة تعيش جوه الدالة!',
            bodyAr:
              'كل مسائل مسار Loops اللي حليناها بحلقات تكرار نقدر نحولها إلى أدوات جاهزة! الفائدة الكبرى إننا بعد ما نكتب int digitSum(int x) أو bool isPrime(int n) مرة واحدة، نقدر نناديها 100 مرة بقيم مختلفة من غير ما نكتب حلقة while أو for من جديد في main().',
            codeExample: {
              title: 'مثال: تحويل sum of digits إلى دالة digitSum',
              code: `int digitSum(int x) {\n    if (x < 0) x = -x;\n    int sum = 0;\n    while (x > 0) {\n        sum += x % 10;\n        x /= 10;\n    }\n    return sum;\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn6-count-digits',
            titleEn: 'Count Digits Function',
            titleAr: 'دالة حساب عدد الخانات countDigits',
            promptAr:
              'من مسار Loops: اكتب دالة int countDigits(int x) ترجع عدد خانات العدد x. انتبه للحالة الحدية x = 0 حيث عدد الخانات يساوي 1!',
            difficulty: 'easy',
            kind: 'function_code',
            order: 1,
            functionSignature: 'int countDigits(int x)',
            starterCode: `int countDigits(int x) {\n    // تذكر حالة x == 0\n}`,
            explanationAr: 'عالج if (x == 0) return 1; أولاً ثم تعامل مع السالب إن وجد وعدّ مرات القسمة على 10.',
            edgeCasesAr: ['x = 0 -> يرجع 1', 'عدد سالب مثل -42 -> يرجع 2'],
            testCases: [
              {
                id: 'fn6-cd-1',
                descriptionAr: 'اختبار 4096 و 0 و -75',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << countDigits(4096) << " " << countDigits(0) << " " << countDigits(-75);\n    return 0;\n}`,
                expectedStdout: '4 1 2',
                isHidden: false,
              },
              {
                id: 'fn6-cd-h1',
                descriptionAr: 'اختبار مخفي لخانة واحدة وأرقام كبيرة',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << countDigits(9) << " " << countDigits(100000);\n    return 0;\n}`,
                expectedStdout: '1 6',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Digit Manipulation Loops',
              sourceProblem: 'Count digits of a number',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn6-first-digit',
            titleEn: 'First Digit Function',
            titleAr: 'دالة استخراج أول خانة firstDigit',
            promptAr:
              'من مسألة First digit: اكتب دالة int firstDigit(int x) ترجع أول خانة من اليسار للعدد الموجب x (مثال: 739 يرجع 7).',
            difficulty: 'function',
            kind: 'function_code',
            order: 2,
            functionSignature: 'int firstDigit(int x)',
            starterCode: `int firstDigit(int x) {\n    // اقسم على 10 مادام x >= 10\n}`,
            explanationAr: 'while (x >= 10) x /= 10; return x;',
            testCases: [
              {
                id: 'fn6-fd-1',
                descriptionAr: 'اختبار 739 و 5',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << firstDigit(739) << " " << firstDigit(5);\n    return 0;\n}`,
                expectedStdout: '7 5',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Basics',
              sourceLesson: 'Sheet Basics II / Loops Digits',
              sourceProblem: 'First digit',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn6-factorial',
            titleEn: 'Factorial Function (Loop)',
            titleAr: 'دالة المضروب long long factorial',
            promptAr:
              'اكتب دالة long long factorial(int n) تحسب n! باستخدام حلقة تكرار. تذكر أن factorial(0) = 1.',
            difficulty: 'function',
            kind: 'function_code',
            order: 3,
            functionSignature: 'long long factorial(int n)',
            starterCode: `long long factorial(int n) {\n    long long res = 1;\n    // اضرب من 2 إلى n\n    return res;\n}`,
            explanationAr: 'استخدم long long لتجنب overflow، واضرب في كل دورة من 2 حتى n.',
            testCases: [
              {
                id: 'fn6-fac-1',
                descriptionAr: 'اختبار factorial(0), factorial(5), factorial(10)',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << factorial(0) << " " << factorial(5) << " " << factorial(10);\n    return 0;\n}`,
                expectedStdout: '1 120 3628800',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'For Loops & Accumulators',
              sourceProblem: 'Factorial of n',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn6-is-prime',
            titleEn: 'Prime Check Function (bool)',
            titleAr: 'دالة فحص العدد الأولي bool isPrime',
            promptAr:
              'من مسار Loops: اكتب دالة bool isPrime(int n) ترجع true إذا كان n أولياً، و false غير ذلك (الأعداد <= 1 ليست أولية).',
            difficulty: 'function',
            kind: 'function_code',
            order: 4,
            functionSignature: 'bool isPrime(int n)',
            starterCode: `bool isPrime(int n) {\n    if (n <= 1) return false;\n    // افحص القواسم من 2 حتى i * i <= n\n    return true;\n}`,
            explanationAr: 'إذا قبل n القسمة على أي i من 2 حتى جذر n يرجع false فوراً.',
            edgeCasesAr: ['n <= 1 ليس أولياً', 'n = 2 هو أصغر عدد أولي'],
            testCases: [
              {
                id: 'fn6-pr-1',
                descriptionAr: 'اختبار 1، 2، 9، 17',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << isPrime(1) << " " << isPrime(2) << " " << isPrime(9) << " " << isPrime(17);\n    return 0;\n}`,
                expectedStdout: '0 1 0 1',
                isHidden: false,
              },
              {
                id: 'fn6-pr-h1',
                descriptionAr: 'أعداد أكبر مخفية',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << isPrime(97) << " " << isPrime(100);\n    return 0;\n}`,
                expectedStdout: '1 0',
                isHidden: true,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Prime & Divisors',
              sourceProblem: 'Check whether a number is prime',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn6-is-palindrome',
            titleEn: 'Palindrome Number Function',
            titleAr: 'دالة العدد المتناظر bool isPalindrome',
            promptAr:
              'من مسار Loops: اكتب دالة bool isPalindrome(int x) ترجع true إذا كان العدد يُقرأ من اليمين كاليسار (مثل 121 و 0)، و false للأعداد السالبة أو غير المتناظرة.',
            difficulty: 'challenge',
            kind: 'function_code',
            order: 5,
            functionSignature: 'bool isPalindrome(int x)',
            starterCode: `bool isPalindrome(int x) {\n    if (x < 0) return false;\n    // اعكس الرقم في متغير rev ثم قارنه بـ x الأصلي\n}`,
            explanationAr: 'احتفظ بنسخة من x الأصلي واعكس الخانات في rev ثم أعد rev == original.',
            testCases: [
              {
                id: 'fn6-pal-1',
                descriptionAr: 'اختبار 121، 123، -121',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << isPalindrome(121) << " " << isPalindrome(123) << " " << isPalindrome(-121);\n    return 0;\n}`,
                expectedStdout: '1 0 0',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Reverse & Palindrome',
              sourceProblem: 'Check palindrome number',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: تحويل مسائل اللوب لدوال',
          passingScore: 100,
          questions: [
            {
              id: 'fn6-gate-1',
              type: 'fix_bug',
              badgeAr: 'سؤال البوابة',
              headingAr: 'اكتشاف عيب الحالة الحدية في isPrime',
              promptAr:
                'لماذا تفشل دالة تفحص القواسم من 2 إلى n-1 إذا مررنا لها n = 1؟',
              codeSnippet: `bool buggyPrime(int n) {\n    for (int i = 2; i < n; i++) {\n        if (n % i == 0) return false;\n    }\n    return true;\n}`,
              options: [
                { id: 'a', label: 'الحلقة لا تعمل أصلاً وترجع true مع أن 1 ليس أولياً' },
                { id: 'b', label: 'تسبب قسمة على صفر' },
                { id: 'c', label: 'تدخل في حلقة لا نهائية' },
              ],
              correctOptionId: 'a',
              isGateQuestion: true,
              relatedSectionId: 'fn-6-refactor',
              explanationAr: 'الشرط 2 < 1 خطأ من البداية فتخرج الحلقة مباشرة وترجع true، لذا يلزم if (n <= 1) return false;.',
              points: 10,
              difficulty: 'medium',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'دوال بتشتغل مع بعض',
        shortTitle: 'تكوين الدوال',
        slug: 'fn-combining-and-nested-loops',
        lessonNumber: 63,
        order: 3,
        estimatedDuration: 12,
        contentTags: 'تكوين الدوال، حلقات متداخلة',
        objectives: [
          'استدعاء دالة مساعدة (Helper Function) من داخل دالة أخرى أو حلقة خارجية',
          'تبسيط مسائل الحلقات المتداخلة مثل عدّ الأعداد الأولية ومجموع خانات سلسلة أرقام',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nint digitSum(int x) {\n    int s = 0;\n    while (x > 0) { s += x % 10; x /= 10; }\n    return s;\n}`,
        sections: [
          {
            id: 'fn-7-compose',
            headingAr: 'تقسيم الحلقات المتداخلة إلى دوال متعاونة',
            bodyAr:
              'في Nested Loops كان الكود يبقى حلقة جوه حلقة وصعب القراءة. الآن الدالة المساعدة (مثل isPrime أو digitSum) تتكفل بالحلقة الداخلية، والحلقة الخارجية تصبح نظيفة وسهلة الفهم والتصحيح!',
            codeExample: {
              title: 'مثال: عدّ الأعداد الأولية حتى n باستدعاء isPrime',
              code: `int countPrimesUpTo(int n) {\n    int count = 0;\n    for (int i = 2; i <= n; i++) {\n        if (isPrime(i)) count++;\n    }\n    return count;\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn7-count-primes',
            titleEn: 'Count Primes Up To N (Using Helper)',
            titleAr: 'عدّ الأعداد الأولية حتى n',
            promptAr:
              'افترض وجود دالة bool isPrime(int n) معرّفة مسبقاً أو اكتب كلتيهما: أكمل دالة int countPrimesUpTo(int n) التي ترجع عدد الأعداد الأولية من 1 إلى n.',
            difficulty: 'function',
            kind: 'function_code',
            order: 1,
            functionSignature: 'int countPrimesUpTo(int n)',
            starterCode: `bool isPrime(int n) {\n    if (n <= 1) return false;\n    for (int i = 2; i * i <= n; i++)\n        if (n % i == 0) return false;\n    return true;\n}\n\nint countPrimesUpTo(int n) {\n    // استدعِ isPrime داخل حلقة من 2 إلى n\n}`,
            explanationAr: 'أنشئ عداداً count = 0 وزده كلما أعادت isPrime(i) القيمة true.',
            testCases: [
              {
                id: 'fn7-cp-1',
                descriptionAr: 'عدد الأولية حتى 10 و 20',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << countPrimesUpTo(10) << " " << countPrimesUpTo(20);\n    return 0;\n}`,
                expectedStdout: '4 8',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Nested Loops Problems',
              sourceProblem: 'Count prime numbers up to n',
              adaptationType: 'adapted',
            },
          },
          {
            id: 'fn7-sum-digits-list',
            titleEn: 'Sum of Digits for Range',
            titleAr: 'مجموع خانات الأعداد من 1 إلى n',
            promptAr:
              'من مسألة Sum of digits of each number and sum of all: اكتب دالة int digitSum(int x) ثم دالة int totalDigitSumRange(int a, int b) تجمع مجموع خانات كل عدد من a إلى b.',
            difficulty: 'challenge',
            kind: 'function_code',
            order: 2,
            functionSignature: 'int totalDigitSumRange(int a, int b)',
            starterCode: `int digitSum(int x) {\n    int s = 0;\n    while (x > 0) { s += x % 10; x /= 10; }\n    return s;\n}\n\nint totalDigitSumRange(int a, int b) {\n    // استدعِ digitSum لكل i من a إلى b واجمع النتائج\n}`,
            explanationAr: 'بدلاً من كتابة حلقة while داخل حلقة for، نستدعي digitSum(i) ببساطة.',
            testCases: [
              {
                id: 'fn7-sdr-1',
                descriptionAr: 'مجموع خانات الأعداد من 9 إلى 12 (9 + 1 + 2 + 3 = 15)',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << totalDigitSumRange(9, 12);\n    return 0;\n}`,
                expectedStdout: '15',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Nested Loops',
              sourceProblem: 'Sum of digits of each integer and sum of all',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: دوال بتشتغل مع بعض',
          passingScore: 100,
          questions: [
            {
              id: 'fn7-gate-1',
              type: 'ordering',
              badgeAr: 'سؤال البوابة',
              headingAr: 'ترتيب تقسيم مسألة مركبة',
              promptAr: 'رتب خطوات بناء حل برمجي منظم لعدّ الأعداد المتناظرة والأولية في مدى معين:',
              options: [
                { id: 'step1', label: 'كتابة الدوال المساعدة الصغيرة (isPrime و isPalindrome)' },
                { id: 'step2', label: 'اختبار كل دالة مساعدة منفردة بحالات حدية' },
                { id: 'step3', label: 'تجميعها في دالة أو حلقة خارجية داخل main()' },
              ],
              correctOrder: ['step1', 'step2', 'step3'],
              isGateQuestion: true,
              relatedSectionId: 'fn-7-compose',
              explanationAr: 'نبني الوحدات الصغيرة أولاً ونختبرها قبل دمجها في المسألة الكبيرة.',
              points: 10,
              difficulty: 'medium',
              order: 1,
            },
          ],
        },
      },
    ],
  },
  {
    trackSlug: 'functions',
    order: 11,
    title: 'الدوال: الاستدعاء الذاتي والمشروع',
    slug: 'fn-recursion-and-capstone',
    description:
      'فهم الاستدعاء الذاتي عبر تتبع مكدس النداءات (Call Stack) ثم بناء مشروع محلل الأرقام المعياري بالدوال.',
    lessons: [
      {
        title: 'الاستدعاء الذاتي',
        shortTitle: 'Recursion',
        slug: 'fn-recursion',
        lessonNumber: 64,
        order: 1,
        estimatedDuration: 12,
        contentTags: 'أنيميشن، Call Stack، Recursion',
        objectives: [
          'تتبع factorial(4) على الـ Call Stack خطوة بخطوة قبل كتابة الكود',
          'تحديد Base Case و Recursive Case لمنع Stack Overflow',
          'كتابة factorial و power(x, n) ومقارنتها بالحلقات',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\nlong long factorialRec(int n) {\n    if (n <= 1) return 1;\n    return n * factorialRec(n - 1);\n}`,
        sections: [
          {
            id: 'fn-8-recursion',
            headingAr: 'كيف يفهم الـ Call Stack دالة factorial(4)؟',
            bodyAr:
              'الاستدعاء الذاتي (Recursion) يعني أن الدالة تنادي نفسها على نسخة أصغر من المشكلة. كل نداء يفتح "إطار" (Stack Frame) جديد في الذاكرة يحفظ قيمته الخاصة. لا تكتمل العملية إلا عند الوصول للحالة الأساسية (Base Case) ثم ترتد القيم للأعلى واحدة تلو الأخرى.',
            codeExample: {
              title: 'مقارنة Recursion مع Loop في power(x, n)',
              code: `long long powerRec(long long x, int n) {\n    if (n == 0) return 1;        // Base case\n    return x * powerRec(x, n - 1); // Recursive case\n}`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [RECURSION_STACK_ANIMATION],
        practiceExercises: [
          {
            id: 'fn8-trace-stack',
            titleEn: 'Trace Recursive Call Depth',
            titleAr: 'تتبع ناتج الاستدعاء الذاتي البسيط',
            promptAr: 'ما المخرجات الناتجة عند استدعاء countdown(3)؟',
            difficulty: 'trace',
            kind: 'trace',
            order: 1,
            starterCode: `#include <iostream>\nusing namespace std;\n\nvoid countdown(int n) {\n    if (n == 0) return;\n    cout << n << " ";\n    countdown(n - 1);\n}\nint main() {\n    countdown(3);\n    return 0;\n}`,
            expectedStdout: '3 2 1 ',
            explanationAr: 'يطبع 3 ثم ينادي countdown(2) فيطبع 2 ثم countdown(1) فيطبع 1 ثم يتوقف عند 0.',
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Recursion Progression',
              sourceProblem: 'Trace factorial / recursion stack',
              adaptationType: 'supporting_trace',
            },
          },
          {
            id: 'fn8-power-rec',
            titleEn: 'Recursive Power Function power(x, n)',
            titleAr: 'كتابة دالة الأس الاستدعائية power(x, n)',
            promptAr:
              'اكتب دالة استدعائية long long powerRec(long long x, int n) تحسب x مرفوعة للأس n (حيث n >= 0) بدون استخدام حلقات تكرار.',
            difficulty: 'function',
            kind: 'function_code',
            order: 2,
            functionSignature: 'long long powerRec(long long x, int n)',
            starterCode: `long long powerRec(long long x, int n) {\n    // Base case: n == 0\n    // Recursive case: x * powerRec(x, n - 1)\n}`,
            explanationAr: 'عند n == 0 أرجع 1، وإلا أرجع x * powerRec(x, n - 1).',
            testCases: [
              {
                id: 'fn8-pw-1',
                descriptionAr: 'اختبار powerRec(2, 5) و powerRec(7, 0)',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << powerRec(2, 5) << " " << powerRec(7, 0);\n    return 0;\n}`,
                expectedStdout: '32 1',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Recursion Practice',
              sourceProblem: 'power(x, n)',
              adaptationType: 'adapted',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: الاستدعاء الذاتي',
          passingScore: 100,
          questions: [
            {
              id: 'fn8-gate-1',
              type: 'multiple_choice',
              badgeAr: 'سؤال البوابة',
              headingAr: 'دور الـ Base Case',
              promptAr: 'ماذا يحدث إذا نسينا كتابة Base Case في دالة استدعائية؟',
              options: [
                { id: 'a', label: 'تتوقف الدالة تلقائياً عند القيمة صفر' },
                { id: 'b', label: 'يمتلئ مكدس الذاكرة ويحدث Stack Overflow' },
                { id: 'c', label: 'يحوّلها المترجم إلى حلقة while تلقائياً' },
              ],
              correctOptionId: 'b',
              isGateQuestion: true,
              relatedSectionId: 'fn-8-recursion',
              explanationAr: 'كل استدعاء يحجز Stack Frame جديد؛ وبدون شرط التوقف ينفد الـ Stack وينهار البرنامج.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'تدريب شامل ومشروع تطبيقي',
        shortTitle: 'مشروع محلل الأرقام',
        slug: 'fn-mixed-practice-capstone',
        lessonNumber: 65,
        order: 2,
        estimatedDuration: 20,
        contentTags: 'مشروع تطبيقي، Number Analyzer، دمج الدوال',
        objectives: [
          'تقسيم برنامج Number Analyzer إلى 7 دوال واضحة المسؤوليات',
          'بناء الدوال تدريجياً واختبار كل مرحلة على حدة قبل التكامل النهائي',
        ],
        requiredPracticeCount: 2,
        starterCode: `#include <iostream>\nusing namespace std;\n\n// المرحلة 1: countDigits, digitSum, reverseNumber\n// المرحلة 2: isPalindrome, isPrime`,
        sections: [
          {
            id: 'fn-9-stages',
            headingAr: 'مراحل بناء محلل الأرقام المعياري (Modular Number Analyzer)',
            bodyAr:
              'بدلاً من كتابة كل شيء في دالة main عملاقة مثل نهاية مسار Loops، ستقسم المشروع إلى وحدات صغيرة مترابطة: countDigits، و digitSum، و reverseNumber، و isPalindrome، و isPrime، و findMaximum، و calculateAverage، ثم تدير حلقة الإدخال في main عبر استدعاء هذه الدوال.',
            codeExample: {
              title: 'هيكل التدرج الموصى به',
              code: `// قائمة المهام:\n// [1] countDigits(int x) & digitSum(int x)\n// [2] reverseNumber(int x) & isPalindrome(int x)\n// [3] isPrime(int n)\n// [4] findMaximum(int currentMax, int val) & calculateAverage(int sum, int count)`,
              standard: 'C++17',
            },
          },
        ],
        animationBlocks: [],
        practiceExercises: [
          {
            id: 'fn9-stage-1-reverse',
            titleEn: 'Capstone Stage 1: reverseNumber(x)',
            titleAr: 'المرحلة 1: دالة عكس الرقم reverseNumber',
            promptAr:
              'اكتب دالة int reverseNumber(int x) تعكس خانات العدد الصحيح الموجب x (مثال: 1204 يرجع 4021). ستستخدم هذه الدالة لاحقاً داخل isPalindrome.',
            difficulty: 'function',
            kind: 'function_code',
            order: 1,
            functionSignature: 'int reverseNumber(int x)',
            starterCode: `int reverseNumber(int x) {\n    int rev = 0;\n    // كرر حتى x == 0\n    return rev;\n}`,
            explanationAr: 'في كل دورة: rev = rev * 10 + (x % 10); x /= 10;.',
            testCases: [
              {
                id: 'fn9-rev-1',
                descriptionAr: 'عكس 1204 و 5',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    cout << reverseNumber(1204) << " " << reverseNumber(5);\n    return 0;\n}`,
                expectedStdout: '4021 5',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Number Analyzer Capstone',
              sourceProblem: 'Number Analyzer Modular Stage 1',
              adaptationType: 'extended',
            },
          },
          {
            id: 'fn9-stage-2-analyze',
            titleEn: 'Capstone Integration: Analyze Batch',
            titleAr: 'المرحلة النهائية: دالة analyzePair (تكامل الدوال)',
            promptAr:
              'اكتب الدوال المساعدة calculateAverage(double sum, int count) و findMaximum(int a, int b) ودالة summarize(int a, int b) التي تطبع: Max=..., Avg=... (تحقق من count > 0 لتفادي القسمة على صفر).',
            difficulty: 'challenge',
            kind: 'function_code',
            order: 2,
            functionSignature: 'void summarizePair(int a, int b)',
            starterCode: `int findMaximum(int a, int b) {\n    return a > b ? a : b;\n}\ndouble calculateAverage(double sum, int count) {\n    return count > 0 ? sum / count : 0.0;\n}\nvoid summarizePair(int a, int b) {\n    // اطبع: Max=<max> Avg=<avg>\n}`,
            explanationAr: 'استدعِ findMaximum(a, b) و calculateAverage(a + b, 2) في تنسيق "Max=X Avg=Y".',
            testCases: [
              {
                id: 'fn9-sum-1',
                descriptionAr: 'اختبار تكامل 4 و 9',
                harnessCode: `#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() {\n    summarizePair(4, 9);\n    return 0;\n}`,
                expectedStdout: 'Max=9 Avg=6.5',
                isHidden: false,
              },
            ],
            sourceRef: {
              sourceTrack: 'Loops',
              sourceLesson: 'Number Analyzer Capstone',
              sourceProblem: 'Function-based Number Analyzer Integration',
              adaptationType: 'extended',
            },
          },
        ],
        quiz: {
          title: 'بوابة إتقان: مشروع محلل الأرقام',
          passingScore: 100,
          questions: [
            {
              id: 'fn9-gate-1',
              type: 'multiple_choice',
              badgeAr: 'سؤال البوابة النهائي',
              headingAr: 'المعمارية السليمة للمشروع',
              promptAr:
                'عند كتابة calculateAverage(double sum, int count) لمشروع Number Analyzer، ما أهم حالة حدية يجب حمايتها قبل القسمة؟',
              options: [
                { id: 'a', label: 'التحقق من أن count > 0 لتفادي القسمة على صفر' },
                { id: 'b', label: 'التأكد أن sum رقم زوجي دائماً' },
                { id: 'c', label: 'استخدام void بدلاً من double' },
              ],
              correctOptionId: 'a',
              isGateQuestion: true,
              relatedSectionId: 'fn-9-stages',
              explanationAr: 'إذا لم يدخل المستخدم أي رقم صالح (count == 0) فإن القسمة على صفر ستكسر الحسابات.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
    ],
  },
];
