import type { AnimationBlockData, LessonSectionData } from '../models/LessonContent.js';
import type { QuizQuestionData } from '../models/Quiz.js';

export interface SeedLessonInput {
  title: string;
  shortTitle?: string;
  slug: string;
  estimatedDuration?: number;
  contentTags?: string;
  starterCode?: string;
  sections?: LessonSectionData[];
  animationBlocks?: AnimationBlockData[];
  quiz?: {
    title: string;
    passingScore: number;
    questions: QuizQuestionData[];
  };
}

export interface SeedUnitInput {
  order: number;
  title: string;
  slug: string;
  description: string;
  lessons: SeedLessonInput[];
}

export const POINTER_ANIMATION_BLOCK: AnimationBlockData = {
  id: 'anim-pointers-memory',
  type: 'memory_visualization',
  title: 'Memory',
  code: 'int x = 5;\nint* p = &x;\n*p = 9;',
  steps: [
    {
      id: 'step-0',
      captionAr: 'الـ memory فاضية. كل خانة ليها address.',
      highlightLine: null,
      cells: [
        {
          id: 'x',
          name: 'x',
          address: '0x10',
          value: null,
          type: 'value',
          highlight: 'none',
        },
        {
          id: 'p',
          name: 'p',
          address: '0x14',
          value: null,
          type: 'pointer',
          highlight: 'none',
        },
      ],
    },
    {
      id: 'step-1',
      captionAr: 'المتغير x اتخزن في الـ memory عند address 0x10 بقيمة 5.',
      highlightLine: 0,
      cells: [
        {
          id: 'x',
          name: 'x',
          address: '0x10',
          value: '5',
          type: 'value',
          highlight: 'active',
        },
        {
          id: 'p',
          name: 'p',
          address: '0x14',
          value: null,
          type: 'pointer',
          highlight: 'none',
        },
      ],
    },
    {
      id: 'step-2',
      captionAr:
        'المؤشر p بيخزن عنوان x وهو 0x10، وبيشاور عليه في الـ memory.',
      highlightLine: 1,
      cells: [
        {
          id: 'x',
          name: 'x',
          address: '0x10',
          value: '5',
          type: 'value',
          highlight: 'target',
        },
        {
          id: 'p',
          name: 'p',
          address: '0x14',
          value: '0x10',
          type: 'pointer',
          highlight: 'active',
          pointsToId: 'x',
        },
      ],
    },
    {
      id: 'step-3',
      captionAr:
        'تعديل *p يعني تعديل القيمة الموجودة في العنوان 0x10 مباشرة، فتصبح x = 9.',
      highlightLine: 2,
      cells: [
        {
          id: 'x',
          name: 'x',
          address: '0x10',
          value: '9',
          type: 'value',
          highlight: 'mutated',
        },
        {
          id: 'p',
          name: 'p',
          address: '0x14',
          value: '0x10',
          type: 'pointer',
          highlight: 'active',
          pointsToId: 'x',
        },
      ],
    },
  ],
};

export const SEED_UNITS: SeedUnitInput[] = [
  {
    order: 1,
    title: 'Basics',
    slug: 'basics',
    description: 'أساسيات لغة C++: المتغيرات، أنواع البيانات، الإدخال والإخراج والعمليات الحسابية.',
    lessons: [
      {
        title: 'From Code to Program',
        slug: 'from-code-to-program',
        quiz: {
          title: 'اختبار From Code to Program',
          passingScore: 60,
          questions: [
            {
              id: 'l1-q1',
              type: 'multiple_choice',
              badgeAr: 'تمرين',
              headingAr: 'أساسيات تشغيل برنامج C++',
              promptAr: 'ما اسم الدالة الرئيسية التي يبدأ منها تنفيذ أي برنامج C++؟',
              codeSnippet:
                '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello";\n    return 0;\n}',
              options: [
                { id: 'o1', label: 'start()', isCodeOrValue: true },
                { id: 'o2', label: 'main()', isCodeOrValue: true },
                { id: 'o3', label: 'init()', isCodeOrValue: true },
              ],
              correctOptionId: 'o2',
              explanationAr:
                'في لغة C++ يبدأ نظام التشغيل التنفيذ دائماً من دالة main().',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      {
        title: 'Variables',
        slug: 'variables',
        starterCode:
          '#include <iostream>\nusing namespace std;\n\nint main() {\n    int age = 21;\n    cout << age << endl;\n    return 0;\n}',
        animationBlocks: [
          {
            id: 'anim-variables-memory',
            type: 'memory_visualization',
            title: 'Memory',
            code: 'int score = 10;\nscore = 25;',
            steps: [
              {
                id: 'v-0',
                captionAr: 'حجز مكان للمتغير score في الـ Memory.',
                highlightLine: null,
                cells: [
                  {
                    id: 'score',
                    name: 'score',
                    address: '0x20',
                    value: null,
                    type: 'value',
                    highlight: 'none',
                  },
                ],
              },
              {
                id: 'v-1',
                captionAr: 'تخزين القيمة الابتدائية 10 داخل score.',
                highlightLine: 0,
                cells: [
                  {
                    id: 'score',
                    name: 'score',
                    address: '0x20',
                    value: '10',
                    type: 'value',
                    highlight: 'active',
                  },
                ],
              },
              {
                id: 'v-2',
                captionAr: 'تحديث القيمة إلى 25 في نفس عنوان الذاكرة.',
                highlightLine: 1,
                cells: [
                  {
                    id: 'score',
                    name: 'score',
                    address: '0x20',
                    value: '25',
                    type: 'value',
                    highlight: 'mutated',
                  },
                ],
              },
            ],
          },
        ],
        quiz: {
          title: 'اختبار درس Variables',
          passingScore: 60,
          questions: [
            {
              id: 'var-q1',
              type: 'predict_output',
              badgeAr: 'تمرين',
              headingAr: 'توقع قبل ما تشوف',
              promptAr: 'إيه الـ output؟',
              codeSnippet: 'int a = 4;\na = a + 6;\ncout << a;',
              options: [
                { id: 'o1', label: '4', isCodeOrValue: true },
                { id: 'o2', label: '10', isCodeOrValue: true },
                { id: 'o3', label: '6', isCodeOrValue: true },
              ],
              correctOptionId: 'o2',
              explanationAr: 'تم تحديث قيمة المتغير a لتصبح 4 + 6 = 10.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      { title: 'Data Types', slug: 'data-types' },
      { title: 'Input and Output: cout and cin', slug: 'cout-and-cin' },
      { title: 'Arithmetic Operators', slug: 'arithmetic-operators' },
      { title: 'Type Casting', slug: 'type-casting' },
      { title: 'Integer Overflow', slug: 'integer-overflow' },
    ],
  },
  {
    order: 2,
    title: 'Control Flow',
    slug: 'control-flow',
    description: 'التحكم في مسار التنفيذ باستخدام الشروط والحلقات التكرارية.',
    lessons: [
      {
        title: 'if and else',
        slug: 'if-and-else',
        quiz: {
          title: 'اختبار if and else',
          passingScore: 60,
          questions: [
            {
              id: 'if-q1',
              type: 'predict_output',
              badgeAr: 'تمرين',
              headingAr: 'توقع قبل ما تشوف',
              promptAr: 'إيه الـ output؟',
              codeSnippet:
                'int x = 8;\nif (x > 10) cout << "High";\nelse cout << "Low";',
              options: [
                { id: 'o1', label: 'High', isCodeOrValue: true },
                { id: 'o2', label: 'Low', isCodeOrValue: true },
                { id: 'o3', label: 'Error', isCodeOrValue: false },
              ],
              correctOptionId: 'o2',
              explanationAr: 'الشرط x > 10 غير محقق لأن 8 ليست أكبر من 10، فيتم تنفيذ else.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
          ],
        },
      },
      { title: 'Logical Operators', slug: 'logical-operators' },
      { title: 'switch', slug: 'switch' },
      { title: 'while Loop', slug: 'while-loop' },
      { title: 'for Loop', slug: 'for-loop' },
      { title: 'Nested Loops', slug: 'nested-loops' },
      { title: 'break and continue', slug: 'break-and-continue' },
    ],
  },
  {
    order: 3,
    title: 'Functions',
    slug: 'functions',
    description: 'الدوال، تمرير القيم، الـ Call Stack، والنطاق، والاستدعاء التكراري Recursion.',
    lessons: [
      { title: 'Your First Function', slug: 'your-first-function' },
      { title: 'Pass by Value', slug: 'pass-by-value' },
      { title: 'The Call Stack', slug: 'the-call-stack' },
      { title: 'Scope and Lifetime', slug: 'scope-and-lifetime' },
      {
        title: 'Overloading and Default Arguments',
        slug: 'overloading-and-default-arguments',
      },
      { title: 'Recursion', slug: 'recursion' },
    ],
  },
  {
    order: 4,
    title: 'Arrays and Strings',
    slug: 'arrays-and-strings',
    description: 'المصفوفات، البحث والفرز، النصوص، ومقدمة إلى std::vector.',
    lessons: [
      { title: 'Arrays', slug: 'arrays' },
      { title: 'Indexing and Bounds', slug: 'indexing-and-bounds' },
      { title: 'Traversal and Searching', slug: 'traversal-and-searching' },
      { title: 'Sorting', slug: 'sorting' },
      { title: '2D Arrays', slug: '2d-arrays' },
      { title: 'Strings', slug: 'strings' },
      { title: 'vector', slug: 'vector' },
    ],
  },
  {
    order: 5,
    title: 'Pointers',
    slug: 'pointers-unit',
    description: 'عناوين الذاكرة، المؤشرات، Dereferencing، المراجع References، و Pointer Arithmetic.',
    lessons: [
      {
        title: 'Addresses and the & Operator',
        shortTitle: 'Addresses',
        slug: 'addresses-and-ampersand',
        estimatedDuration: 5,
        contentTags: 'فيديو، أنيميشن',
      },
      {
        title: 'Pointers',
        shortTitle: 'Pointers',
        slug: 'pointers',
        estimatedDuration: 6,
        contentTags: 'أنيميشن وتمرين',
        starterCode:
          '#include <iostream>\nusing namespace std;\n\nint main() {\n    int x = 5;\n    int* p = &x;\n    *p = 9;\n    cout << x << endl;\n    return 0;\n}',
        sections: [
          {
            id: 'sec-what-is-pointer',
            headingAr: 'يعني إيه Pointer في C++؟',
            bodyAr:
              'في C++، كل متغير يتم حجز مكان له في الـ Memory وله عنوان خاص يسمى Address. الـ Pointer هو متغير وظيفته الأساسية تخزين عنوان متغير آخر بدلاً من تخزين قيمة مباشرة.',
            codeExample: {
              title: 'تعريف Pointer وربطه بمتغير',
              code: 'int score = 42;\nint* ptr = &score;\n\ncout << ptr;   // prints address of score\ncout << *ptr;  // prints 42 (dereferencing)',
              standard: 'C++17',
            },
          },
          {
            id: 'sec-address-vs-value',
            headingAr: 'الفرق بين الـ Address والـ Value',
            bodyAr:
              'استخدام &x يعطينا عنوان x في الذاكرة (Address)، بينما استخدام *p مع المؤشر يقرأ أو يعدل القيمة المخزنة داخل ذلك العنوان (Dereferencing). لاحظ أن تغيير *p يغيّر قيمة المتغير الأصلي x نفسه.',
          },
        ],
        animationBlocks: [POINTER_ANIMATION_BLOCK],
        quiz: {
          title: 'اختبار درس Pointers',
          passingScore: 60,
          questions: [
            {
              id: 'q1',
              type: 'predict_output',
              badgeAr: 'تمرين',
              headingAr: 'توقع قبل ما تشوف',
              promptAr: 'إيه الـ output؟',
              codeSnippet: 'int x = 5;\nint* p = &x;\n*p = 9;\ncout << x;',
              options: [
                { id: 'opt-5', label: '5', isCodeOrValue: true },
                { id: 'opt-9', label: '9', isCodeOrValue: true },
                { id: 'opt-0x10', label: '0x10', isCodeOrValue: true },
              ],
              correctOptionId: 'opt-9',
              explanationAr:
                'المؤشر p يشير إلى عنوان المتغير x. عند تنفيذ *p = 9 يتم تعديل القيمة الموجودة في عنوان x نفسه، لذلك طباعة x تُظهر 9.',
              points: 10,
              difficulty: 'easy',
              order: 1,
            },
            {
              id: 'q2',
              type: 'multiple_choice',
              badgeAr: 'تمرين',
              headingAr: 'اختبر فهمك للـ Address',
              promptAr: 'أي تعبير يُرجع عنوان المتغير x في الـ Memory؟',
              codeSnippet: 'int x = 10;\nint* p = &x;',
              options: [
                { id: 'opt-a', label: '*x', isCodeOrValue: true },
                { id: 'opt-b', label: '&x', isCodeOrValue: true },
                { id: 'opt-c', label: '*p', isCodeOrValue: true },
              ],
              correctOptionId: 'opt-b',
              explanationAr:
                'المعامل & (Address-of Operator) يُرجع عنوان المتغير في الذاكرة، أما *p فيقوم بـ Dereferencing للحصول على القيمة.',
              points: 10,
              difficulty: 'easy',
              order: 2,
            },
            {
              id: 'q3',
              type: 'predict_output',
              badgeAr: 'تمرين',
              headingAr: 'توقع قبل ما تشوف',
              promptAr: 'ما هي قيمة a بعد تنفيذ الكود التالي؟',
              codeSnippet:
                'int a = 3;\nint* ptr = &a;\n*ptr = *ptr + 4;\ncout << a;',
              options: [
                { id: 'opt-3', label: '3', isCodeOrValue: true },
                { id: 'opt-7', label: '7', isCodeOrValue: true },
                {
                  id: 'opt-addr',
                  label: 'Address of a',
                  isCodeOrValue: false,
                },
              ],
              correctOptionId: 'opt-7',
              explanationAr:
                '*ptr تقرأ قيمة a الحالية (3) ثم تضيف 4 وتخزن النتيجة (7) في نفس موقع a في الذاكرة.',
              points: 10,
              difficulty: 'medium',
              order: 3,
            },
          ],
        },
      },
      {
        title: 'Dereferencing',
        shortTitle: 'Dereferencing',
        slug: 'dereferencing',
        estimatedDuration: 6,
        contentTags: 'فيديو، أنيميشن وتمرين',
      },
      {
        title: 'References',
        shortTitle: 'References',
        slug: 'references',
        estimatedDuration: 5,
        contentTags: 'فيديو وتمرين',
      },
      {
        title: 'Pass by Pointer and by Reference',
        slug: 'pass-by-pointer-and-reference',
      },
      { title: 'Pointers and const', slug: 'pointers-and-const' },
      {
        title: 'Pointer Arithmetic and Arrays',
        slug: 'pointer-arithmetic-and-arrays',
      },
      {
        title: 'nullptr and Dangling Pointers',
        slug: 'nullptr-and-dangling-pointers',
      },
      { title: 'Pointer to Pointer', slug: 'pointer-to-pointer' },
    ],
  },
  {
    order: 6,
    title: 'Dynamic Memory',
    slug: 'dynamic-memory',
    description: 'الفرق بين Stack و Heap، الحجز الديناميكي، تسرب الذاكرة، و Smart Pointers.',
    lessons: [
      { title: 'Stack vs Heap', slug: 'stack-vs-heap' },
      { title: 'new and delete', slug: 'new-and-delete' },
      { title: 'Memory Leaks', slug: 'memory-leaks' },
      { title: 'Dynamic Arrays', slug: 'dynamic-arrays' },
      { title: 'Smart Pointers', slug: 'smart-pointers' },
    ],
  },
  {
    order: 7,
    title: 'Classes and OOP',
    slug: 'classes-and-oop',
    description: 'البرمجة كائنية التوجه في C++: struct، class، Constructors، الوراثة وتعدد الأشكال.',
    lessons: [
      { title: 'struct', slug: 'struct' },
      { title: 'class, public and private', slug: 'class-public-and-private' },
      {
        title: 'Constructors and Destructors',
        slug: 'constructors-and-destructors',
      },
      { title: 'Shallow vs Deep Copy', slug: 'shallow-vs-deep-copy' },
      { title: 'Inheritance', slug: 'inheritance' },
      {
        title: 'Polymorphism and virtual',
        slug: 'polymorphism-and-virtual',
      },
      { title: 'Operator Overloading', slug: 'operator-overloading' },
    ],
  },
  {
    order: 8,
    title: 'Modern C++ and the STL',
    slug: 'modern-cpp-stl',
    description: 'القوالب Templates، حاويات STL، Iterators، Lambdas، Move Semantics والملفات.',
    lessons: [
      { title: 'Templates', slug: 'templates' },
      { title: 'Containers: map and set', slug: 'containers-map-and-set' },
      { title: 'Iterators', slug: 'iterators' },
      { title: 'Algorithms and Lambdas', slug: 'algorithms-and-lambdas' },
      { title: 'Move Semantics', slug: 'move-semantics' },
      { title: 'Exceptions', slug: 'exceptions' },
      { title: 'File I/O', slug: 'file-io' },
      {
        title: 'Headers, Source Files and Linking',
        slug: 'headers-source-linking',
      },
    ],
  },
];

export const SEED_PROJECTS = [
  {
    itemNumber: 57,
    order: 1,
    title: 'Text Adventure Game',
    slug: 'text-adventure-game',
    description:
      'لعبة مغامرات نصية تفاعلية تطبق فيها Control Flow و Functions و Arrays.',
    goalAr:
      'بناء لعبة نصية يتحرك فيها اللاعب بين الغرف، يجمع العناصر، ويواجه تحديات منطقية باستخدام قرارات مبنية على مدخلات المستخدم.',
    skills: ['Control Flow', 'Functions', 'Arrays', 'Strings'],
    requirements: [
      'قائمة بداية واضحة وخريطة لا تقل عن 5 غرف مترابطة.',
      'حالة لاعب تتبع الصحة (HP) والحقيبة (Inventory).',
      'فصل منطق اللعب في دوال منظمة (Functions) دون تكرار.',
      'التحقق من صحة إدخال المستخدم ومنع الأخطاء عند الإدخال غير المتوقع.',
    ],
    suggestedSteps: [
      'صمّم خريطة الغرف كمصفوفة أو هيكل بيانات بسيط.',
      'اكتب حلقة اللعبة الرئيسية (Game Loop) مع عرض حالة اللاعب.',
      'أضف أوامر التنقل والالتقاط والقتال أو حل الألغاز.',
      'اختبر سيناريوهات الفوز والخسارة وإعادة اللعب.',
    ],
    acceptanceCriteria: [
      'إمكانية التنقل بين الغرف والعودة للغرف السابقة.',
      'عمل نظام الحقيبة وإضافة/استخدام عنصر واحد على الأقل.',
      'وجود شرط فوز واضح وشرط خسارة واضح.',
    ],
    starterCode:
      '#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string playerName;\n    cout << "Welcome to the Adventure! Enter your name: ";\n    cin >> playerName;\n    cout << "Hello " << playerName << "! Your journey begins." << endl;\n    return 0;\n}',
    status: 'published' as const,
  },
  {
    itemNumber: 58,
    order: 2,
    title: 'Library Management System',
    slug: 'library-management-system',
    description:
      'نظام متكامل لإدارة المكتبة والكتب والاستعارة باستخدام OOP و File I/O.',
    goalAr:
      'تصميم وبناء نظام مكتبة يدعم إضافة الكتب، البحث عنها، تسجيل الاستعارة والإرجاع، وحفظ البيانات في ملفات نصية.',
    skills: ['Classes & OOP', 'Pointers', 'File I/O', 'STL vector'],
    requirements: [
      'تعريف Class للكتاب (Book) وآخر للمكتبة (Library) مع Encapsulation.',
      'دعم إضافة كتاب جديد، عرض جميع الكتب، والبحث بالعنوان أو المؤلف.',
      'تسجيل استعارة وإرجاع الكتب مع تحديث الحالة المتاحة.',
      'حفظ البيانات وتحميلها من ملف عند تشغيل البرنامج وإغلاقه.',
    ],
    suggestedSteps: [
      'أنشئ class Book بخصائص id, title, author, isBorrowed.',
      'أنشئ class Library يدير std::vector<Book>.',
      'نفّذ دوال الحفظ والقراءة باستخدام fstream.',
      'اربط النظام بقائمة أوامر تفاعلية في main().',
    ],
    acceptanceCriteria: [
      'حفظ الكتب في ملف واسترجاعها بعد إعادة التشغيل.',
      'منع استعارة كتاب مستعار بالفعل.',
      'عدم وجود أخطاء ترجمة وتحذير Memory leak.',
    ],
    starterCode:
      '#include <iostream>\n#include <vector>\n#include <string>\nusing namespace std;\n\nclass Book {\npublic:\n    int id;\n    string title;\n    bool borrowed = false;\n};\n\nint main() {\n    vector<Book> books;\n    cout << "Library Management System Ready" << endl;\n    return 0;\n}',
    status: 'published' as const,
  },
  {
    itemNumber: 59,
    order: 3,
    title: 'Build Your Own vector',
    slug: 'build-your-own-vector',
    description:
      'بناء حاوية ديناميكية مشابهة لـ std::vector باستخدام Dynamic Memory و Templates.',
    goalAr:
      'فهم كيف تعمل حاويات الذاكرة من الداخل عبر تنفيذ Dynamic Array قابلة للتوسيع التلقائي مع إدارة صحيحة للذاكرة.',
    skills: ['Dynamic Memory', 'Templates', 'Move Semantics', 'Rule of Five'],
    requirements: [
      'دعم Templates ليقبل أي نوع بيانات MyVector<T>.',
      'تنفيذ push_back, pop_back, size, capacity, و operator[].',
      'إعادة الحجز (Reallocation) بمضاعفة السعة عند امتلاء المصفوفة.',
      'تنفيذ Destructor و Copy Constructor و Copy Assignment (Deep Copy) و Move.',
    ],
    suggestedSteps: [
      'ابدأ بتخزين data*, currentSize, و capacity.',
      'نفّذ reserve(newCap) لنقل العناصر بأمان إلى مصفوفة جديدة.',
      'أضف فحص الحدود في at(index) مع رمي استثناء out_of_range.',
      'اكتب اختبارات شاملة للنسخ والنقل ومنع تسرب الذاكرة.',
    ],
    acceptanceCriteria: [
      'توسيع السعة تلقائياً عند إضافة عناصر تتجاوز السعة الابتدائية.',
      'عمل Deep Copy دون مشاركة نفس المؤشر بين نسختين.',
      'تحرير كل الذاكرة المحجوزة في Destructor.',
    ],
    starterCode:
      '#include <iostream>\nusing namespace std;\n\ntemplate <typename T>\nclass MyVector {\n    T* data = nullptr;\n    size_t sz = 0;\n    size_t cap = 0;\npublic:\n    size_t size() const { return sz; }\n};\n\nint main() {\n    MyVector<int> v;\n    cout << "Initial size: " << v.size() << endl;\n    return 0;\n}',
    status: 'published' as const,
  },
];
