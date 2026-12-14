import {
  AlertTriangle,
  Eye,
  Film,
  Library,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CodeBlock } from '../../components/ui/CodeBlock';
import { LoadingState } from '../../components/ui/StatusState';
import {
  apiRequest,
  ApiClientError,
  uploadWithProgress,
} from '../../lib/apiClient';
import type {
  CompletionPolicy,
  ContentStatus,
  LessonSection,
  MemoryAnimationBlock,
  PracticeExercise,
  QuizQuestion,
  VideoAssetData,
} from '../../types/learning';
import { LessonVideoPlayer } from '../lessons/LessonVideoPlayer';
import { MemoryAnimationPlayer } from '../lessons/MemoryAnimationPlayer';
import { MemoryAnimationBuilder } from './MemoryAnimationBuilder';

interface AdminLessonEditorProps {
  lessonId: string;
  initialTab?: 'content' | 'video' | 'animation' | 'quiz' | 'preview';
  onBack: () => void;
  onUpdated: () => void;
}

interface LessonEditorPayload {
  lesson: {
    id: string;
    trackSlug?: string;
    unitId: string;
    title: string;
    shortTitle: string;
    slug: string;
    lessonNumber: number;
    estimatedDuration: number;
    completionPolicy: CompletionPolicy;
    requiredPracticeCount?: number;
    status: ContentStatus;
  };
  content: {
    sections: LessonSection[];
    videoAsset: VideoAssetData;
    animationBlocks: MemoryAnimationBlock[];
    codeExamples: Array<{
      id: string;
      title: string;
      code: string;
      standard: string;
    }>;
    practiceExercises?: PracticeExercise[];
    starterCode: string;
  };
}

interface AdminQuizQuestionExtended extends QuizQuestion {
  correctOptionId?: string;
  correctOrder?: string[];
  acceptedAnswers?: string[];
  explanationAr: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  order: number;
  testCases?: Array<{
    id: string;
    descriptionAr: string;
    harnessCode: string;
    expectedStdout: string;
    isHidden: boolean;
  }>;
}

interface AdminQuizPayload {
  quiz: {
    id: string;
    title: string;
    passingScore: number;
    status: ContentStatus;
    questions: AdminQuizQuestionExtended[];
  } | null;
}

interface MediaAssetItem {
  id: string;
  provider: 'cloudinary' | 'external';
  assetId: string;
  publicId?: string | null;
  url: string;
  thumbnailUrl?: string | null;
  title: string;
  durationSeconds: number;
}

export function AdminLessonEditor({
  lessonId,
  initialTab = 'content',
  onBack,
  onUpdated,
}: AdminLessonEditorProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<
    'content' | 'video' | 'animation' | 'quiz' | 'preview'
  >(initialTab);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);

  // Lesson metadata
  const [title, setTitle] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState(5);
  const [completionPolicy, setCompletionPolicy] =
    useState<CompletionPolicy>('manual');
  const [requiredPracticeCount, setRequiredPracticeCount] = useState(0);
  const [lessonStatus, setLessonStatus] = useState<ContentStatus>('published');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Content
  const [sections, setSections] = useState<LessonSection[]>([]);
  const [practiceExercises, setPracticeExercises] = useState<
    PracticeExercise[]
  >([]);
  const [starterCode, setStarterCode] = useState('');
  const [videoAsset, setVideoAsset] = useState<VideoAssetData>({
    provider: 'none',
    hasCaptions: false,
    durationSeconds: 0,
  });
  const [animationBlocks, setAnimationBlocks] = useState<
    MemoryAnimationBlock[]
  >([]);

  // Media library & Cloudinary upload
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [externalVideoTitle, setExternalVideoTitle] = useState('');
  const [externalVideoUrl, setExternalVideoUrl] = useState('');
  const [externalDuration, setExternalDuration] = useState(240);

  // Quiz state
  const [quizTitle, setQuizTitle] = useState('اختبار الدرس');
  const [passingScore, setPassingScore] = useState(60);
  const [questions, setQuestions] = useState<AdminQuizQuestionExtended[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<LessonEditorPayload>(`/admin/lessons/${lessonId}/content`),
      apiRequest<AdminQuizPayload>(`/admin/lessons/${lessonId}/quiz`),
      apiRequest<{ cloudinaryConfigured: boolean }>('/admin/media/config'),
      apiRequest<{ assets: MediaAssetItem[] }>('/admin/media'),
    ])
      .then(([contentRes, quizRes, mediaCfg, mediaList]) => {
        if (!active) return;
        setTitle(contentRes.lesson.title);
        setEstimatedDuration(contentRes.lesson.estimatedDuration);
        setCompletionPolicy(contentRes.lesson.completionPolicy);
        setRequiredPracticeCount(contentRes.lesson.requiredPracticeCount ?? 0);
        setLessonStatus(contentRes.lesson.status);

        setSections(contentRes.content.sections ?? []);
        setPracticeExercises(contentRes.content.practiceExercises ?? []);
        setStarterCode(contentRes.content.starterCode ?? '');
        setVideoAsset(
          contentRes.content.videoAsset ?? {
            provider: 'none',
            hasCaptions: false,
            durationSeconds: 0,
          },
        );
        setAnimationBlocks(contentRes.content.animationBlocks ?? []);
        setCloudinaryConfigured(mediaCfg.cloudinaryConfigured);
        setMediaAssets(mediaList.assets ?? []);

        if (quizRes.quiz) {
          setQuizTitle(quizRes.quiz.title);
          setPassingScore(quizRes.quiz.passingScore);
          setQuestions(quizRes.quiz.questions);
        } else {
          setQuizTitle(`اختبار ${contentRes.lesson.title}`);
          setQuestions([]);
        }
        setIsDirty(false);
        setStatusMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setStatusMsg({
          type: 'error',
          text:
            err instanceof ApiClientError
              ? err.message
              : 'تعذر تحميل بيانات الدرس',
        });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [lessonId]);

  const attemptBack = () => {
    if (isDirty) {
      setShowUnsavedPrompt(true);
    } else {
      onBack();
    }
  };

  const handleSaveMetaAndContent = async () => {
    const errs: Record<string, string> = {};
    if (title.trim().length < 2) {
      errs.title = 'يجب إدخال عنوان واضح للدرس (حرفان على الأقل)';
    }
    if (estimatedDuration < 1 || estimatedDuration > 180) {
      errs.duration = 'المدة يجب أن تكون بين 1 و 180 دقيقة';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setStatusMsg({
        type: 'error',
        text: 'يرجى تصحيح الحقول المحددة قبل الحفظ.',
      });
      return;
    }

    setIsSaving(true);
    setStatusMsg(null);
    try {
      await apiRequest(`/admin/lessons/${lessonId}`, {
        method: 'PATCH',
        body: {
          title: title.trim(),
          estimatedDuration,
          completionPolicy,
          requiredPracticeCount,
          status: lessonStatus,
        },
      });

      await apiRequest(`/admin/lessons/${lessonId}/content`, {
        method: 'PUT',
        body: {
          sections,
          videoAsset,
          animationBlocks,
          codeExamples: [],
          practiceExercises,
          starterCode,
        },
      });

      setIsDirty(false);
      setStatusMsg({
        type: 'success',
        text: 'تم حفظ بيانات الدرس والمحتوى والأنيميشن بنجاح.',
      });
      onUpdated();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err instanceof ApiClientError ? err.message : 'تعذر حفظ التعديلات',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleVideoFileUpload = async (file: File) => {
    if (file.size > 100 * 1024 * 1024) {
      setStatusMsg({
        type: 'error',
        text: 'حجم الفيديو يتجاوز الحد المسموح (100 ميجابايت).',
      });
      return;
    }
    setStatusMsg(null);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('title', title || file.name);
      formData.append('lessonId', lessonId);

      const res = await uploadWithProgress<{
        asset: MediaAssetItem;
      }>('/admin/media/upload', formData, (pct) => setUploadProgress(pct));

      setVideoAsset({
        provider: 'cloudinary',
        assetId: res.asset.assetId,
        publicId: res.asset.publicId,
        url: res.asset.url,
        thumbnailUrl: res.asset.thumbnailUrl,
        title: res.asset.title,
        durationSeconds: res.asset.durationSeconds,
        hasCaptions: false,
      });
      setMediaAssets((prev) => [res.asset, ...prev]);
      setIsDirty(false);
      setStatusMsg({
        type: 'success',
        text: 'تم رفع الفيديو إلى Cloudinary وربطه بالدرس بنجاح.',
      });
      onUpdated();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err instanceof ApiClientError ? err.message : 'فشل رفع ملف الفيديو',
      });
    } finally {
      setUploadProgress(null);
    }
  };

  const handleAttachExternalVideo = async () => {
    if (!externalVideoUrl.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'أدخل رابط فيديو صالحاً قبل الربط.',
      });
      return;
    }
    setIsSaving(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ asset: MediaAssetItem }>(
        '/admin/media/external',
        {
          method: 'POST',
          body: {
            title: externalVideoTitle.trim() || `شرح ${title}`,
            url: externalVideoUrl.trim(),
            durationSeconds: externalDuration,
            lessonId,
          },
        },
      );
      setVideoAsset({
        provider: 'external',
        assetId: res.asset.assetId,
        url: res.asset.url,
        title: res.asset.title,
        durationSeconds: res.asset.durationSeconds,
        hasCaptions: false,
      });
      setMediaAssets((prev) => [res.asset, ...prev]);
      setExternalVideoUrl('');
      setExternalVideoTitle('');
      setStatusMsg({
        type: 'success',
        text: 'تم ربط رابط الفيديو الخارجي بالدرس بنجاح.',
      });
      onUpdated();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err instanceof ApiClientError ? err.message : 'تعذر حفظ رابط الفيديو',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickExistingMedia = async (asset: MediaAssetItem) => {
    const picked: VideoAssetData = {
      provider: asset.provider,
      assetId: asset.assetId,
      publicId: asset.publicId,
      url: asset.url,
      thumbnailUrl: asset.thumbnailUrl,
      title: asset.title,
      durationSeconds: asset.durationSeconds,
      hasCaptions: false,
    };
    setVideoAsset(picked);
    await apiRequest(`/admin/lessons/${lessonId}/content`, {
      method: 'PUT',
      body: {
        sections,
        videoAsset: picked,
        animationBlocks,
        codeExamples: [],
        practiceExercises,
        starterCode,
      },
    });
    setStatusMsg({
      type: 'success',
      text: `تم اختيار الفيديو "${asset.title}" وربطه بالدرس.`,
    });
    onUpdated();
  };

  const handleRemoveVideo = async () => {
    const emptyVideo: VideoAssetData = {
      provider: 'none',
      url: null,
      thumbnailUrl: null,
      hasCaptions: false,
      durationSeconds: 0,
    };
    setVideoAsset(emptyVideo);
    await apiRequest(`/admin/lessons/${lessonId}/content`, {
      method: 'PUT',
      body: {
        sections,
        videoAsset: emptyVideo,
        animationBlocks,
        codeExamples: [],
        practiceExercises,
        starterCode,
      },
    });
    setStatusMsg({ type: 'success', text: 'تمت إزالة الفيديو من الدرس.' });
    onUpdated();
  };

  const handleSaveQuiz = async () => {
    if (questions.length === 0) {
      setStatusMsg({
        type: 'error',
        text: 'أضف سؤالاً واحداً على الأقل قبل حفظ الاختبار.',
      });
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.headingAr.trim() || !q.promptAr.trim() || !q.explanationAr.trim()) {
        setStatusMsg({
          type: 'error',
          text: `السؤال #${i + 1}: تأكد من كتابة العنوان ونص السؤال والتفسير التعليمي.`,
        });
        return;
      }
      if (
        (q.type === 'multiple_choice' ||
          q.type === 'predict_output' ||
          q.type === 'true_false' ||
          q.type === 'fix_bug') &&
        (q.options.length < 2 || !q.correctOptionId)
      ) {
        setStatusMsg({
          type: 'error',
          text: `السؤال #${i + 1}: يجب توفير خيارين على الأقل وتحديد الإجابة الصحيحة.`,
        });
        return;
      }
      if (
        q.type === 'ordering' &&
        (q.options.length < 2 || !q.correctOrder || q.correctOrder.length < 2)
      ) {
        setStatusMsg({
          type: 'error',
          text: `السؤال #${i + 1}: أضف عنصرين على الأقل لترتيبهما.`,
        });
        return;
      }
      if (
        q.type === 'short_answer' &&
        (!q.acceptedAnswers || q.acceptedAnswers.filter(Boolean).length === 0)
      ) {
        setStatusMsg({
          type: 'error',
          text: `السؤال #${i + 1}: أضف إجابة نصية مقبولة واحدة على الأقل.`,
        });
        return;
      }
    }

    setIsSaving(true);
    setStatusMsg(null);
    try {
      await apiRequest(`/admin/lessons/${lessonId}/quiz`, {
        method: 'PUT',
        body: {
          title: quizTitle,
          passingScore,
          attemptsAllowed: null,
          status: 'published',
          questions,
        },
      });
      setIsDirty(false);
      setStatusMsg({ type: 'success', text: 'تم حفظ أسئلة الاختبار بنجاح.' });
      onUpdated();
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text:
          err instanceof ApiClientError ? err.message : 'تعذر حفظ الاختبار',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updateQuestion = (
    qIdx: number,
    patch: Partial<AdminQuizQuestionExtended>,
  ) => {
    setIsDirty(true);
    setQuestions((prev) =>
      prev.map((item, i) => (i === qIdx ? { ...item, ...patch } : item)),
    );
  };

  const addQuestionOption = (qIdx: number) => {
    const q = questions[qIdx];
    const newId = `opt-${Date.now()}-${q.options.length + 1}`;
    const nextOpts = [
      ...q.options,
      { id: newId, label: `خيار ${q.options.length + 1}`, isCodeOrValue: false },
    ];
    updateQuestion(qIdx, {
      options: nextOpts,
      ...(q.type === 'ordering'
        ? { correctOrder: nextOpts.map((o) => o.id) }
        : {}),
    });
  };

  const removeQuestionOption = (qIdx: number, optId: string) => {
    const q = questions[qIdx];
    if (q.options.length <= 2) return;
    const nextOpts = q.options.filter((o) => o.id !== optId);
    updateQuestion(qIdx, {
      options: nextOpts,
      correctOptionId:
        q.correctOptionId === optId ? nextOpts[0]?.id : q.correctOptionId,
      correctOrder: (q.correctOrder ?? []).filter((id) => id !== optId),
    });
  };

  if (isLoading) return <LoadingState message="جاري تحميل محرر الدرس..." />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={attemptBack}
            className="text-[13px] font-semibold text-[var(--color-mint)] hover:underline cursor-pointer"
          >
            ← العودة لقائمة الدروس
          </button>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h2 className="text-[22px] font-bold text-[var(--text-primary)] ltr-inline">
              تحرير: {title}
            </h2>
            {isDirty ? (
              <span className="rounded-full bg-[#E9BE72]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-warning)]">
                تغييرات غير محفوظة
              </span>
            ) : null}
          </div>
        </div>

        <Button
          variant="mint"
          isLoading={isSaving}
          onClick={() => void handleSaveMetaAndContent()}
        >
          <span className="inline-flex items-center gap-2">
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>حفظ التعديلات</span>
          </span>
        </Button>
      </div>

      {/* Unsaved Changes Confirmation Dialog */}
      {showUnsavedPrompt ? (
        <Card
          variant="elevated"
          role="dialog"
          aria-modal="true"
          className="p-4 border-[var(--color-warning)]/60 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-[14px] text-[var(--color-warning)]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>لديك تغييرات غير محفوظة. هل تريد الخروج وتجاهلها؟</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowUnsavedPrompt(false)}
              className="min-h-[36px] py-1 px-3 text-[12px]"
            >
              البقاء وإكمال التعديل
            </Button>
            <Button
              variant="blue"
              onClick={onBack}
              className="min-h-[36px] py-1 px-3 text-[12px] bg-[#F07883]/20 text-[var(--color-error)]"
            >
              تجاهل التغييرات والخروج
            </Button>
          </div>
        </Card>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className={[
            'rounded-2xl border px-4 py-3 text-[14px]',
            statusMsg.type === 'success'
              ? 'border-[var(--color-mint)]/50 bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
              : 'border-[var(--color-error)]/50 bg-[#F07883]/10 text-[var(--color-error)]',
          ].join(' ')}
        >
          {statusMsg.text}
        </div>
      ) : null}

      {/* Editor Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'content', label: 'المحتوى والإعدادات' },
          { id: 'video', label: 'الفيديو والمكتبة' },
          {
            id: 'animation',
            label: `مُنشئ الأنيميشن (${animationBlocks.length})`,
          },
          { id: 'quiz', label: `الاختبار (${questions.length})` },
          { id: 'preview', label: 'معاينة قبل النشر' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={[
              'rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer',
              tab === item.id
                ? 'bg-[var(--color-mint)] text-[#0A1021]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            ].join(' ')}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Content & Settings */}
      {tab === 'content' ? (
        <div className="space-y-4">
          <Card variant="surface" className="p-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="editor-lesson-title"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                عنوان الدرس
              </label>
              <input
                id="editor-lesson-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              />
              {fieldErrors.title ? (
                <p className="text-[12px] text-[var(--color-error)]">
                  {fieldErrors.title}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="editor-lesson-status"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                الحالة (Publish Status)
              </label>
              <select
                id="editor-lesson-status"
                value={lessonStatus}
                onChange={(e) => {
                  setLessonStatus(e.target.value as ContentStatus);
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              >
                <option value="published">منشور (Published)</option>
                <option value="draft">مسودة (Draft)</option>
                <option value="archived">مؤرشف (Archived)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="editor-lesson-duration"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                المدة التقديرية (بالدقائق)
              </label>
              <input
                id="editor-lesson-duration"
                type="number"
                min={1}
                max={180}
                value={estimatedDuration}
                onChange={(e) => {
                  setEstimatedDuration(Number(e.target.value));
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              />
              {fieldErrors.duration ? (
                <p className="text-[12px] text-[var(--color-error)]">
                  {fieldErrors.duration}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="editor-completion-policy"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                سياسة إكمال الدرس
              </label>
              <select
                id="editor-completion-policy"
                value={completionPolicy}
                onChange={(e) => {
                  setCompletionPolicy(e.target.value as CompletionPolicy);
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              >
                <option value="manual">يدوي (Mark as Complete)</option>
                <option value="video_or_manual">مشاهدة الفيديو أو يدوي</option>
                <option value="quiz_required">يتطلب اجتياز الاختبار</option>
                <option value="practice_and_gate">
                  تمارين عملية + سؤال البوابة (Functions)
                </option>
              </select>
            </div>

            {completionPolicy === 'practice_and_gate' ? (
              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="editor-required-practice"
                  className="block text-[13px] text-[var(--text-secondary)]"
                >
                  عدد التمارين العملية المطلوبة قبل الإتمام (الإجمالي بالدرس:{' '}
                  {practiceExercises.length})
                </label>
                <input
                  id="editor-required-practice"
                  type="number"
                  min={0}
                  max={30}
                  value={requiredPracticeCount}
                  onChange={(e) => {
                    setRequiredPracticeCount(Number(e.target.value));
                    setIsDirty(true);
                  }}
                  className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
                />
              </div>
            ) : null}
          </Card>

          <Card variant="surface" className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold">فقرات الشرح والأمثلة</h3>
              <Button
                variant="outline"
                className="min-h-[38px] py-1.5 text-[13px]"
                onClick={() => {
                  setIsDirty(true);
                  setSections((prev) => [
                    ...prev,
                    {
                      id: `sec-${Date.now()}`,
                      headingAr: 'عنوان فرعي جديد',
                      bodyAr: 'اكتب الشرح العربي هنا...',
                    },
                  ]);
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>إضافة فقرة</span>
                </span>
              </Button>
            </div>

            {sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    aria-label={`عنوان الفقرة ${idx + 1}`}
                    value={sec.headingAr}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = { ...sec, headingAr: e.target.value };
                      setSections(next);
                      setIsDirty(true);
                    }}
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px] font-semibold"
                  />
                  <button
                    type="button"
                    aria-label="حذف الفقرة"
                    onClick={() => {
                      setIsDirty(true);
                      setSections((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="p-2 text-[var(--color-error)] hover:bg-black/20 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <textarea
                  rows={3}
                  aria-label={`محتوى الفقرة ${idx + 1}`}
                  value={sec.bodyAr}
                  onChange={(e) => {
                    const next = [...sections];
                    next[idx] = { ...sec, bodyAr: e.target.value };
                    setSections(next);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px]"
                />

                <textarea
                  dir="ltr"
                  rows={3}
                  aria-label={`مثال كود الفقرة ${idx + 1}`}
                  placeholder="Optional C++ code example..."
                  value={sec.codeExample?.code ?? ''}
                  onChange={(e) => {
                    const next = [...sections];
                    next[idx] = {
                      ...sec,
                      codeExample: e.target.value.trim()
                        ? {
                            title: sec.codeExample?.title || 'مثال برمجي',
                            code: e.target.value,
                            standard: 'C++17',
                          }
                        : undefined,
                    };
                    setSections(next);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-code text-[13px]"
                />
              </div>
            ))}

            <div className="space-y-1.5">
              <label
                htmlFor="editor-starter-code"
                className="block text-[13px] text-[var(--text-secondary)]"
              >
                كود البداية في المختبر (Playground Starter Code)
              </label>
              <textarea
                id="editor-starter-code"
                dir="ltr"
                rows={5}
                value={starterCode}
                onChange={(e) => {
                  setStarterCode(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 font-code text-[13px]"
              />
            </div>
          </Card>
        </div>
      ) : null}

      {/* Tab 2: Video & Media Library Picker */}
      {tab === 'video' ? (
        <div className="space-y-4">
          <Card variant="surface" className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Film className="h-5 w-5 text-[var(--color-mint)]" aria-hidden="true" />
                <h3 className="text-[16px] font-bold">
                  إدارة فيديو الدرس (Cloudinary + روابط خارجية)
                </h3>
              </div>
              <span
                className={[
                  'rounded-full px-3 py-1 text-[12px] font-semibold',
                  cloudinaryConfigured
                    ? 'bg-[var(--color-mint-soft)] text-[var(--color-mint)]'
                    : 'bg-[#E9BE72]/20 text-[var(--color-warning)]',
                ].join(' ')}
              >
                {cloudinaryConfigured
                  ? 'Cloudinary مفعّل'
                  : 'Cloudinary غير مُهيأ في .env'}
              </span>
            </div>

            {!cloudinaryConfigured ? (
              <p className="text-[13px] text-[var(--color-warning)]">
                لرفع ملفات الفيديو مباشرة، أضف{' '}
                <code className="ltr-inline">CLOUDINARY_CLOUD_NAME</code> و{' '}
                <code className="ltr-inline">CLOUDINARY_API_KEY</code> و{' '}
                <code className="ltr-inline">CLOUDINARY_API_SECRET</code> في{' '}
                <code className="ltr-inline">server/.env</code>. يمكنك حالياً ربط رابط فيديو خارجي أو الاختيار من المكتبة.
              </p>
            ) : null}

            {/* Direct Upload */}
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center space-y-3">
              <Upload className="mx-auto h-7 w-7 text-[var(--color-mint)]" aria-hidden="true" />
              <label
                htmlFor="lesson-video-file-input"
                className="block text-[14px] text-[var(--text-primary)]"
              >
                رفع ملف فيديو مباشر (MP4 / WebM / MOV — حتى 100MB)
              </label>
              <input
                id="lesson-video-file-input"
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleVideoFileUpload(f);
                }}
                className="mx-auto block text-[13px] text-[var(--text-secondary)] file:ml-3 file:rounded-xl file:border-0 file:bg-[var(--color-mint)] file:px-4 file:py-2 file:font-semibold file:text-[#0A1021] cursor-pointer"
              />

              {uploadProgress !== null ? (
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-[var(--bg-card)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-mint)] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-[12px] text-[var(--color-mint)]">
                    جاري الرفع: {uploadProgress}%
                  </p>
                </div>
              ) : null}
            </div>

            {/* External URL Attachment */}
            <div className="border-t border-[var(--border-card)] pt-4 space-y-3">
              <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
                أو ربط رابط فيديو خارجي / Cloudinary URL
              </h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  aria-label="عنوان الفيديو الخارجي"
                  placeholder="عنوان الفيديو"
                  value={externalVideoTitle}
                  onChange={(e) => setExternalVideoTitle(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
                />
                <input
                  type="url"
                  dir="ltr"
                  aria-label="رابط الفيديو"
                  placeholder="https://res.cloudinary.com/.../video.mp4"
                  value={externalVideoUrl}
                  onChange={(e) => setExternalVideoUrl(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
                />
                <input
                  type="number"
                  min={0}
                  aria-label="مدة الفيديو بالثواني"
                  placeholder="المدة بالثواني"
                  value={externalDuration}
                  onChange={(e) => setExternalDuration(Number(e.target.value))}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
                />
              </div>
              <Button
                variant="blue"
                isLoading={isSaving}
                onClick={() => void handleAttachExternalVideo()}
              >
                ربط رابط الفيديو بالدرس
              </Button>
            </div>
          </Card>

          {/* Media Library Picker */}
          {mediaAssets.length > 0 ? (
            <Card variant="surface" className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Library className="h-4 w-4 text-[var(--color-mint)]" aria-hidden="true" />
                <h4 className="text-[15px] font-bold">
                  أو اختر من مكتبة الفيديوهات ({mediaAssets.length})
                </h4>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {mediaAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{asset.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {asset.provider} · {asset.durationSeconds} ثانية
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={videoAsset.assetId === asset.assetId ? 'mint' : 'outline'}
                      onClick={() => void handlePickExistingMedia(asset)}
                      className="min-h-[34px] py-1 px-3 text-[12px] shrink-0"
                    >
                      {videoAsset.assetId === asset.assetId ? 'مُختار' : 'استخدام'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {videoAsset.url ? (
            <Card variant="surface" className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold">
                  الفيديو الحالي ({videoAsset.provider})
                </span>
                <Button
                  variant="outline"
                  className="min-h-[36px] py-1 px-3 text-[12px] text-[var(--color-error)]"
                  onClick={() => void handleRemoveVideo()}
                >
                  حذف الفيديو من الدرس
                </Button>
              </div>
              <LessonVideoPlayer videoAsset={videoAsset} />
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* Tab 3: Guided Visual Memory Animation Builder */}
      {tab === 'animation' ? (
        <MemoryAnimationBuilder
          animations={animationBlocks}
          onChange={(next) => {
            setAnimationBlocks(next);
            setIsDirty(true);
          }}
        />
      ) : null}

      {/* Tab 4: Dynamic 7-Type Quiz Builder */}
      {tab === 'quiz' ? (
        <Card variant="surface" className="p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="quiz-title-input"
                className="block text-[12px] text-[var(--text-secondary)] mb-1"
              >
                عنوان الاختبار
              </label>
              <input
                id="quiz-title-input"
                type="text"
                value={quizTitle}
                onChange={(e) => {
                  setQuizTitle(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              />
            </div>
            <div>
              <label
                htmlFor="quiz-passing-score"
                className="block text-[12px] text-[var(--text-secondary)] mb-1"
              >
                درجة النجاح (%)
              </label>
              <input
                id="quiz-passing-score"
                type="number"
                min={0}
                max={100}
                value={passingScore}
                onChange={(e) => {
                  setPassingScore(Number(e.target.value));
                  setIsDirty(true);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[14px]"
              />
            </div>
          </div>

          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[var(--color-mint)]">
                  سؤال #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsDirty(true);
                    setQuestions((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  className="text-[var(--color-error)] text-[12px] cursor-pointer hover:underline"
                >
                  حذف السؤال
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  aria-label={`عنوان السؤال ${idx + 1}`}
                  value={q.headingAr}
                  onChange={(e) =>
                    updateQuestion(idx, { headingAr: e.target.value })
                  }
                  placeholder="العنوان (مثال: توقع قبل ما تشوف)"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                />
                <select
                  aria-label={`نوع السؤال ${idx + 1}`}
                  value={q.type}
                  onChange={(e) => {
                    const nextType = e.target.value as QuizQuestion['type'];
                    const defaults: Partial<AdminQuizQuestionExtended> = {
                      type: nextType,
                    };
                    if (nextType === 'true_false') {
                      defaults.options = [
                        { id: 'true', label: 'صح' },
                        { id: 'false', label: 'خطأ' },
                      ];
                      defaults.correctOptionId = 'true';
                    } else if (nextType === 'short_answer') {
                      defaults.acceptedAnswers = q.acceptedAnswers?.length
                        ? q.acceptedAnswers
                        : [''];
                    } else if (nextType === 'ordering') {
                      const opts =
                        q.options.length >= 2
                          ? q.options
                          : [
                              { id: 's1', label: 'الخطوة الأولى' },
                              { id: 's2', label: 'الخطوة الثانية' },
                            ];
                      defaults.options = opts;
                      defaults.correctOrder = opts.map((o) => o.id);
                    } else if (nextType === 'function_code') {
                      defaults.functionSignature =
                        q.functionSignature || 'int solve(int x)';
                      defaults.starterCode =
                        q.starterCode || 'int solve(int x) {\n    return x;\n}';
                      defaults.testCases = q.testCases?.length
                        ? q.testCases
                        : [
                            {
                              id: 'tc-1',
                              descriptionAr: 'اختبار الدالة الأساسي',
                              harnessCode:
                                '#include <iostream>\nusing namespace std;\n{{STUDENT_CODE}}\nint main() { cout << solve(5); return 0; }',
                              expectedStdout: '5',
                              isHidden: false,
                            },
                          ];
                    } else if (q.options.length < 2) {
                      defaults.options = [
                        { id: 'opt-1', label: 'خيار 1' },
                        { id: 'opt-2', label: 'خيار 2' },
                      ];
                      defaults.correctOptionId = 'opt-1';
                    }
                    updateQuestion(idx, defaults);
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                >
                  <option value="predict_output">توقع المخرجات (Predict Output)</option>
                  <option value="multiple_choice">اختيار من متعدد (MCQ)</option>
                  <option value="true_false">صح / خطأ (True / False)</option>
                  <option value="fix_bug">اكتشاف خطأ (Fix Bug)</option>
                  <option value="ordering">ترتيب خطوات (Ordering)</option>
                  <option value="short_answer">إجابة قصيرة (Short Answer)</option>
                  <option value="function_code">كتابة دالة (Function C++)</option>
                </select>
              </div>

              <input
                type="text"
                aria-label={`نص السؤال ${idx + 1}`}
                value={q.promptAr}
                onChange={(e) =>
                  updateQuestion(idx, { promptAr: e.target.value })
                }
                placeholder="نص السؤال بالعربية"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
              />

              <textarea
                dir="ltr"
                rows={3}
                aria-label={`مقطع الكود للسؤال ${idx + 1}`}
                value={q.codeSnippet ?? ''}
                onChange={(e) =>
                  updateQuestion(idx, { codeSnippet: e.target.value })
                }
                placeholder="C++ snippet (optional)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-code text-[13px]"
              />

              {/* Dynamic Choice / Ordering Options */}
              {q.type === 'multiple_choice' ||
              q.type === 'predict_output' ||
              q.type === 'true_false' ||
              q.type === 'fix_bug' ||
              q.type === 'ordering' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                      {q.type === 'ordering'
                        ? 'عناصر الترتيب الصحيح (من الأول للأخير):'
                        : 'الخيارات (اختر الإجابة الصحيحة):'}
                    </span>
                    {q.type !== 'true_false' ? (
                      <button
                        type="button"
                        onClick={() => addQuestionOption(idx)}
                        className="text-[12px] font-semibold text-[var(--color-mint)] hover:underline cursor-pointer"
                      >
                        + إضافة خيار
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => (
                      <div key={opt.id} className="flex items-center gap-1.5">
                        {q.type !== 'ordering' ? (
                          <input
                            type="radio"
                            aria-label={`تحديد الخيار ${optIdx + 1} كإجابة صحيحة`}
                            name={`correct-${q.id}`}
                            checked={q.correctOptionId === opt.id}
                            onChange={() =>
                              updateQuestion(idx, { correctOptionId: opt.id })
                            }
                          />
                        ) : (
                          <span className="text-[11px] font-bold text-[var(--color-mint)] px-1">
                            #{optIdx + 1}
                          </span>
                        )}
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => {
                            const nextOpts = [...q.options];
                            nextOpts[optIdx] = { ...opt, label: e.target.value };
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[13px]"
                        />
                        {q.type !== 'true_false' && q.options.length > 2 ? (
                          <button
                            type="button"
                            aria-label="حذف الخيار"
                            onClick={() => removeQuestionOption(idx, opt.id)}
                            className="p-1 text-[var(--color-error)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Short Answer Editor */}
              {q.type === 'short_answer' ? (
                <div className="space-y-1">
                  <label className="block text-[12px] text-[var(--text-secondary)]">
                    الإجابات المقبولة (افصل بينها بفاصلة `|` مثلاً: 15 | 15.0):
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={(q.acceptedAnswers ?? []).join(' | ')}
                    onChange={(e) =>
                      updateQuestion(idx, {
                        acceptedAnswers: e.target.value
                          .split('|')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-code text-[13px]"
                  />
                </div>
              ) : null}

              {/* Function Code Editor */}
              {q.type === 'function_code' ? (
                <div className="space-y-2 rounded-xl border border-[var(--border-card)] bg-[var(--bg-card)] p-3">
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="Signature: int solve(int x)"
                    value={q.functionSignature ?? ''}
                    onChange={(e) =>
                      updateQuestion(idx, { functionSignature: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 font-code text-[12px]"
                  />
                  <textarea
                    dir="ltr"
                    rows={3}
                    placeholder="Starter function code..."
                    value={q.starterCode ?? ''}
                    onChange={(e) =>
                      updateQuestion(idx, { starterCode: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 font-code text-[12px]"
                  />
                </div>
              ) : null}

              <input
                type="text"
                aria-label={`التفسير التعليمي للسؤال ${idx + 1}`}
                value={q.explanationAr}
                onChange={(e) =>
                  updateQuestion(idx, { explanationAr: e.target.value })
                }
                placeholder="التفسير التعليمي بعد الإجابة"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
              />
            </div>
          ))}

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setIsDirty(true);
                setQuestions((prev) => [
                  ...prev,
                  {
                    id: `q-${Date.now()}`,
                    type: 'predict_output',
                    badgeAr: 'تمرين',
                    headingAr: 'توقع قبل ما تشوف',
                    promptAr: 'إيه الـ output؟',
                    codeSnippet: 'int x = 2;\ncout << x * 3;',
                    options: [
                      { id: 'opt-1', label: '2', isCodeOrValue: true },
                      { id: 'opt-2', label: '6', isCodeOrValue: true },
                      { id: 'opt-3', label: '3', isCodeOrValue: true },
                    ],
                    correctOptionId: 'opt-2',
                    explanationAr: 'حاصل ضرب 2 في 3 يساوي 6.',
                    points: 10,
                    difficulty: 'easy',
                    order: prev.length + 1,
                  },
                ]);
              }}
            >
              + إضافة سؤال جديد
            </Button>

            <Button
              variant="mint"
              isLoading={isSaving}
              onClick={() => void handleSaveQuiz()}
            >
              حفظ الاختبار
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Tab 5: Preview */}
      {tab === 'preview' ? (
        <div className="space-y-4">
          <Card
            variant="elevated"
            className="p-4 flex items-center gap-2 text-[13px] text-[var(--color-mint)]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>معاينة شكل الدرس للطالب ({lessonStatus})</span>
          </Card>
          <h3 className="text-[24px] font-bold ltr-inline">{title}</h3>
          {animationBlocks[0] ? (
            <MemoryAnimationPlayer animation={animationBlocks[0]} />
          ) : null}
          {videoAsset.url ? <LessonVideoPlayer videoAsset={videoAsset} /> : null}
          {sections.map((s) => (
            <Card key={s.id} variant="surface" className="p-5 space-y-2">
              <h4 className="text-[17px] font-bold">{s.headingAr}</h4>
              <p className="text-[15px] text-[var(--text-secondary)]">
                {s.bodyAr}
              </p>
              {s.codeExample ? <CodeBlock code={s.codeExample.code} /> : null}
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
