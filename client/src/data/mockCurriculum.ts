import type {
  CapstoneProjectSummary,
  LessonDetail,
  LessonQuiz,
  UnitSummary,
} from '../types/learning';

interface RawUnitSeed {
  id: string;
  order: number;
  title: string;
  slug: string;
  lessons: Array<{
    title: string;
    shortTitle?: string;
    slug: string;
    estimatedMinutes?: number;
    contentTags?: string;
  }>;
}

const RAW_UNITS: RawUnitSeed[] = [
  {
    id: 'unit-1',
    order: 1,
    title: 'Basics',
    slug: 'basics',
    lessons: [
      { title: 'From Code to Program', slug: 'from-code-to-program' },
      { title: 'Variables', slug: 'variables' },
      { title: 'Data Types', slug: 'data-types' },
      { title: 'Input and Output: cout and cin', slug: 'cout-and-cin' },
      { title: 'Arithmetic Operators', slug: 'arithmetic-operators' },
      { title: 'Type Casting', slug: 'type-casting' },
      { title: 'Integer Overflow', slug: 'integer-overflow' },
    ],
  },
  {
    id: 'unit-2',
    order: 2,
    title: 'Control Flow',
    slug: 'control-flow',
    lessons: [
      { title: 'if and else', slug: 'if-and-else' },
      { title: 'Logical Operators', slug: 'logical-operators' },
      { title: 'switch', slug: 'switch' },
      { title: 'while Loop', slug: 'while-loop' },
      { title: 'for Loop', slug: 'for-loop' },
      { title: 'Nested Loops', slug: 'nested-loops' },
      { title: 'break and continue', slug: 'break-and-continue' },
    ],
  },
  {
    id: 'unit-3',
    order: 3,
    title: 'Functions',
    slug: 'functions',
    lessons: [
      { title: 'Your First Function', slug: 'your-first-function' },
      { title: 'Pass by Value', slug: 'pass-by-value' },
      { title: 'The Call Stack', slug: 'the-call-stack' },
      { title: 'Scope and Lifetime', slug: 'scope-and-lifetime' },
      { title: 'Overloading and Default Arguments', slug: 'overloading-and-default-arguments' },
      { title: 'Recursion', slug: 'recursion' },
    ],
  },
  {
    id: 'unit-4',
    order: 4,
    title: 'Arrays and Strings',
    slug: 'arrays-and-strings',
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
    id: 'unit-5',
    order: 5,
    title: 'Pointers',
    slug: 'pointers-unit',
    lessons: [
      {
        title: 'Addresses and the & Operator',
        shortTitle: 'Addresses',
        slug: 'addresses-and-ampersand',
        estimatedMinutes: 5,
        contentTags: 'فيديو، أنيميشن',
      },
      {
        title: 'Pointers',
        shortTitle: 'Pointers',
        slug: 'pointers',
        estimatedMinutes: 6,
        contentTags: 'أنيميشن وتمرين',
      },
      {
        title: 'Dereferencing',
        shortTitle: 'Dereferencing',
        slug: 'dereferencing',
        estimatedMinutes: 6,
        contentTags: 'فيديو، أنيميشن وتمرين',
      },
      {
        title: 'References',
        shortTitle: 'References',
        slug: 'references',
        estimatedMinutes: 5,
        contentTags: 'فيديو وتمرين',
      },
      { title: 'Pass by Pointer and by Reference', slug: 'pass-by-pointer-and-reference' },
      { title: 'Pointers and const', slug: 'pointers-and-const' },
      { title: 'Pointer Arithmetic and Arrays', slug: 'pointer-arithmetic-and-arrays' },
      { title: 'nullptr and Dangling Pointers', slug: 'nullptr-and-dangling-pointers' },
      { title: 'Pointer to Pointer', slug: 'pointer-to-pointer' },
    ],
  },
  {
    id: 'unit-6',
    order: 6,
    title: 'Dynamic Memory',
    slug: 'dynamic-memory',
    lessons: [
      { title: 'Stack vs Heap', slug: 'stack-vs-heap' },
      { title: 'new and delete', slug: 'new-and-delete' },
      { title: 'Memory Leaks', slug: 'memory-leaks' },
      { title: 'Dynamic Arrays', slug: 'dynamic-arrays' },
      { title: 'Smart Pointers', slug: 'smart-pointers' },
    ],
  },
  {
    id: 'unit-7',
    order: 7,
    title: 'Classes and OOP',
    slug: 'classes-and-oop',
    lessons: [
      { title: 'struct', slug: 'struct' },
      { title: 'class, public and private', slug: 'class-public-and-private' },
      { title: 'Constructors and Destructors', slug: 'constructors-and-destructors' },
      { title: 'Shallow vs Deep Copy', slug: 'shallow-vs-deep-copy' },
      { title: 'Inheritance', slug: 'inheritance' },
      { title: 'Polymorphism and virtual', slug: 'polymorphism-and-virtual' },
      { title: 'Operator Overloading', slug: 'operator-overloading' },
    ],
  },
  {
    id: 'unit-8',
    order: 8,
    title: 'Modern C++ and the STL',
    slug: 'modern-cpp-stl',
    lessons: [
      { title: 'Templates', slug: 'templates' },
      { title: 'Containers: map and set', slug: 'containers-map-and-set' },
      { title: 'Iterators', slug: 'iterators' },
      { title: 'Algorithms and Lambdas', slug: 'algorithms-and-lambdas' },
      { title: 'Move Semantics', slug: 'move-semantics' },
      { title: 'Exceptions', slug: 'exceptions' },
      { title: 'File I/O', slug: 'file-io' },
      { title: 'Headers, Source Files and Linking', slug: 'headers-source-linking' },
    ],
  },
];

let globalLessonCounter = 0;

export const INITIAL_UNITS: UnitSummary[] = RAW_UNITS.map((unit) => ({
  id: unit.id,
  order: unit.order,
  title: unit.title,
  slug: unit.slug,
  lessons: unit.lessons.map((lesson) => {
    globalLessonCounter += 1;
    const lessonNumber = globalLessonCounter;

    // 28 completed lessons (Units 1-4 = 27 + Lesson 28 "Addresses"), Lesson 29 ("Pointers") = current
    const status =
      lessonNumber <= 28
        ? 'completed'
        : lessonNumber === 29
          ? 'current'
          : 'upcoming';

    return {
      id: `lesson-${lessonNumber}`,
      lessonNumber,
      unitId: unit.id,
      slug: lesson.slug,
      title: lesson.title,
      shortTitle: lesson.shortTitle ?? lesson.title,
      estimatedMinutes: lesson.estimatedMinutes ?? 5,
      contentTags: lesson.contentTags ?? 'فيديو، أنيميشن',
      status,
    };
  }),
}));

export const CAPSTONE_PROJECTS: CapstoneProjectSummary[] = [
  {
    id: 'project-1',
    itemNumber: 57,
    title: 'Text Adventure Game',
    slug: 'text-adventure-game',
    summary: 'بناء لعبة مغامرات نصية باستخدام Control Flow, Functions, و Arrays.',
    skills: ['Control Flow', 'Functions', 'Strings'],
  },
  {
    id: 'project-2',
    itemNumber: 58,
    title: 'Library Management System',
    slug: 'library-management-system',
    summary: 'إدارة الكتب والاستعارة باستخدام OOP, Pointers, و File I/O.',
    skills: ['Classes & OOP', 'Pointers', 'File I/O'],
  },
  {
    id: 'project-3',
    itemNumber: 59,
    title: 'Build Your Own vector',
    slug: 'build-your-own-vector',
    summary: 'تنفيذ حاوية ديناميكية خاصة بك مع Dynamic Memory و Templates.',
    skills: ['Dynamic Memory', 'Templates', 'Move Semantics'],
  },
];

export const POINTER_LESSON_DETAIL: LessonDetail = {
  id: 'lesson-29',
  lessonNumber: 29,
  unitNumber: 5,
  unitTitle: 'Pointers',
  slug: 'pointers',
  title: 'Pointers',
  estimatedMinutes: 6,
  videoAsset: {
    provider: 'none',
    title: 'شرح Pointers وعلاقتها بالـ Memory',
    durationSeconds: 255,
    hasCaptions: true,
    url: null,
  },
  animationBlocks: [
    {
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
          captionAr: 'المؤشر p بيخزن عنوان x وهو 0x10، وبيشاور عليه في الـ memory.',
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
    },
  ],
  sections: [
    {
      id: 'sec-what-is-pointer',
      headingAr: 'يعني إيه Pointer في C++؟',
      bodyAr:
        'في C++، كل متغير يتم حجز مكان له في الـ Memory وله عنوان خاص يسمى Address. الـ Pointer هو متغير وظيفته الأساسية تخزين عنوان متغير آخر بدلاً من تخزين قيمة مباشرة.',
      codeExample: {
        title: 'تعريف Pointer وربطه بمتغير',
        code: 'int score = 42;\nint* ptr = &score;\n\ncout << ptr;   // prints address of score\ncout << *ptr;  // prints 42 (dereferencing)',
      },
    },
    {
      id: 'sec-address-vs-value',
      headingAr: 'الفرق بين الـ Address والـ Value',
      bodyAr:
        'استخدام &x يعطينا عنوان x في الذاكرة (Address)، بينما استخدام *p مع المؤشر يقرأ أو يعدل القيمة المخزنة داخل ذلك العنوان (Dereferencing). لاحظ أن تغيير *p يغيّر قيمة المتغير الأصلي x نفسه.',
    },
  ],
  prevLessonSlug: 'addresses-and-ampersand',
  nextLessonSlug: 'dereferencing',
};

export const POINTER_QUIZ: LessonQuiz = {
  id: 'quiz-pointers',
  lessonSlug: 'pointers',
  lessonTitle: 'Pointers',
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
        { id: 'opt-addr', label: 'Address of a', isCodeOrValue: false },
      ],
      correctOptionId: 'opt-7',
      explanationAr:
        '*ptr تقرأ قيمة a الحالية (3) ثم تضيف 4 وتخزن النتيجة (7) في نفس موقع a في الذاكرة.',
    },
  ],
};
