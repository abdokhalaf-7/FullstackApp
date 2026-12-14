import {
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Edit3,
  Film,
  Layers,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState, LoadingState } from '../../components/ui/StatusState';
import { useSiteSettings } from '../../context/useSiteSettings';
import { apiRequest, ApiClientError } from '../../lib/apiClient';
import type { ContentStatus } from '../../types/learning';
import { AdminLessonEditor } from './AdminLessonEditor';

type AdminSection =
  | 'overview'
  | 'units'
  | 'lessons'
  | 'quizzes'
  | 'media'
  | 'projects'
  | 'students'
  | 'settings';

interface OverviewResponse {
  metrics: {
    studentCount: number;
    unitCount: number;
    publishedLessons: number;
    draftLessons: number;
    archivedLessons: number;
    totalLessons: number;
    quizCount: number;
    mediaCount: number;
    projectCount: number;
  };
  integrations: {
    cloudinaryConfigured: boolean;
    judge0Configured: boolean;
  };
  recentLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    timestamp: string;
  }>;
}

interface AdminTrack {
  id: string;
  slug: string;
  titleEn: string;
  titleAr: string;
  description: string;
  order: number;
  status: ContentStatus;
}

interface AdminUnit {
  id: string;
  trackSlug: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  status: ContentStatus;
  lessonsCount: number;
}

interface AdminLesson {
  id: string;
  trackSlug: string;
  unitId: string;
  title: string;
  slug: string;
  lessonNumber: number;
  order: number;
  estimatedDuration: number;
  status: ContentStatus;
  hasVideo: boolean;
  animationCount: number;
  practiceCount: number;
  questionsCount: number;
}

interface AdminMediaAsset {
  id: string;
  provider: 'cloudinary' | 'external';
  assetId: string;
  url: string;
  title: string;
  durationSeconds: number;
  createdAt: string;
}

interface AdminStudent {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'disabled';
  completedLessons: number;
  totalLessons: number;
  quizAttemptsCount: number;
}

interface StudentDetailResponse {
  student: {
    id: string;
    name: string;
    email: string;
    status: string;
    lastLessonSlug: string | null;
    lastLoginAt: string | null;
    createdAt: string;
  };
  progress: Array<{
    lessonId: string;
    lessonTitle: string;
    lessonSlug: string;
    status: string;
    completedExercisesCount: number;
    quizPassed: boolean;
  }>;
  recentAttempts: Array<{
    id: string;
    lessonTitle: string;
    score: number;
    passed: boolean;
    submittedAt: string;
  }>;
}

interface AdminProject {
  id: string;
  itemNumber: number;
  title: string;
  slug: string;
  description: string;
  goalAr: string;
  skills: string[];
  requirements: string[];
  suggestedSteps: string[];
  acceptanceCriteria: string[];
  status: ContentStatus;
}

interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: string;
}

export function AdminDashboardPage() {
  const { refreshSettings } = useSiteSettings();
  const [section, setSection] = useState<AdminSection>('overview');
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editorInitialTab, setEditorInitialTab] = useState<
    'content' | 'video' | 'animation' | 'quiz' | 'preview'
  >('content');

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [tracks, setTracks] = useState<AdminTrack[]>([]);
  const [units, setUnits] = useState<AdminUnit[]>([]);
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [mediaAssets, setMediaAssets] = useState<AdminMediaAsset[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [trackFilter, setTrackFilter] = useState<string>('all');

  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [studentPagination, setStudentPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [selectedStudentDetail, setSelectedStudentDetail] =
    useState<StudentDetailResponse | null>(null);

  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [editingProject, setEditingProject] = useState<AdminProject | null>(
    null,
  );
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);

  // Unit Create / Edit states
  const [newUnitTrack, setNewUnitTrack] = useState('cpp-core');
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [newUnitSlug, setNewUnitSlug] = useState('');
  const [newUnitDesc, setNewUnitDesc] = useState('');
  const [editingUnit, setEditingUnit] = useState<AdminUnit | null>(null);

  // Create Lesson form
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonSlug, setNewLessonSlug] = useState('');

  // Project Create / Edit fields
  const [projTitle, setProjTitle] = useState('');
  const [projSlug, setProjSlug] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projGoal, setProjGoal] = useState('');
  const [projSkillsText, setProjSkillsText] = useState('');
  const [projReqText, setProjReqText] = useState('');
  const [projCriteriaText, setProjCriteriaText] = useState('');
  const [projStatus, setProjStatus] = useState<ContentStatus>('draft');

  // Confirmation dialogs
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
    secondaryLabel?: string;
    onSecondary?: () => Promise<void>;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Admin Contact & WhatsApp Settings state
  const [contactPhoneInput, setContactPhoneInput] = useState('');
  const [whatsappNumberInput, setWhatsappNumberInput] = useState('');
  const [contactEmailInput, setContactEmailInput] = useState('');
  const [whatsappMessageInput, setWhatsappMessageInput] = useState('');
  const [githubSocialInput, setGithubSocialInput] = useState('');
  const [youtubeSocialInput, setYoutubeSocialInput] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [contactMessages, setContactMessages] = useState<AdminContactMessage[]>(
    [],
  );

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [ov, tr, un, le, pr, md] = await Promise.all([
        apiRequest<OverviewResponse>('/admin/overview'),
        apiRequest<{ tracks: AdminTrack[] }>('/admin/tracks'),
        apiRequest<{ units: AdminUnit[] }>('/admin/units'),
        apiRequest<{ lessons: AdminLesson[] }>('/admin/lessons'),
        apiRequest<{ projects: AdminProject[] }>('/admin/projects'),
        apiRequest<{ assets: AdminMediaAsset[] }>('/admin/media'),
      ]);
      setOverview(ov);
      setTracks(tr.tracks);
      setUnits(un.units);
      setLessons(le.lessons);
      setProjects(pr.projects);
      setMediaAssets(md.assets);
      if (!selectedUnitId && un.units[0]) {
        setSelectedUnitId(un.units[0].id);
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحميل لوحة الإدارة',
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedUnitId]);

  const loadStudents = useCallback(async (search: string, pageNum: number) => {
    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: '15',
      });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{
        students: AdminStudent[];
        pagination: { page: number; totalPages: number; total: number };
      }>(`/admin/students?${params.toString()}`);
      setStudents(res.students);
      setStudentPagination(res.pagination);
    } catch {
      // Handled silently during search
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<OverviewResponse>('/admin/overview'),
      apiRequest<{ tracks: AdminTrack[] }>('/admin/tracks'),
      apiRequest<{ units: AdminUnit[] }>('/admin/units'),
      apiRequest<{ lessons: AdminLesson[] }>('/admin/lessons'),
      apiRequest<{ projects: AdminProject[] }>('/admin/projects'),
      apiRequest<{ assets: AdminMediaAsset[] }>('/admin/media'),
      apiRequest<{
        settings: {
          contactPhone: string;
          whatsappNumber: string;
          contactEmail: string;
          whatsappDefaultMessage: string;
          socialLinks?: { github?: string; youtube?: string };
        };
        messages: AdminContactMessage[];
      }>('/admin/settings/contact'),
    ])
      .then(([ov, tr, un, le, pr, md, cs]) => {
        if (!active) return;
        setOverview(ov);
        setTracks(tr.tracks);
        setUnits(un.units);
        setLessons(le.lessons);
        setProjects(pr.projects);
        setMediaAssets(md.assets);
        setContactPhoneInput(cs.settings.contactPhone ?? '');
        setWhatsappNumberInput(cs.settings.whatsappNumber ?? '');
        setContactEmailInput(cs.settings.contactEmail ?? '');
        setWhatsappMessageInput(cs.settings.whatsappDefaultMessage ?? '');
        setGithubSocialInput(cs.settings.socialLinks?.github ?? '');
        setYoutubeSocialInput(cs.settings.socialLinks?.youtube ?? '');
        setContactMessages(cs.messages ?? []);
        setSelectedUnitId((prev) => prev || un.units[0]?.id || '');
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'تعذر تحميل لوحة الإدارة',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (section !== 'students') return;
    let active = true;
    const params = new URLSearchParams({
      page: String(studentPage),
      limit: '15',
    });
    if (studentSearch.trim()) params.set('search', studentSearch.trim());
    apiRequest<{
      students: AdminStudent[];
      pagination: { page: number; totalPages: number; total: number };
    }>(`/admin/students?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setStudents(res.students);
        setStudentPagination(res.pagination);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [section, studentSearch, studentPage]);

  const handleCreateUnit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      await apiRequest('/admin/units', {
        method: 'POST',
        body: {
          trackSlug: newUnitTrack,
          title: newUnitTitle.trim(),
          slug: newUnitSlug.trim().toLowerCase(),
          description: newUnitDesc.trim(),
          order: units.length + 1,
          status: 'draft',
        },
      });
      setNewUnitTitle('');
      setNewUnitSlug('');
      setNewUnitDesc('');
      setFeedback('تمت إضافة الوحدة بنجاح.');
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر إنشاء الوحدة',
      );
    }
  };

  const handleSaveEditedUnit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUnit) return;
    setError(null);
    try {
      await apiRequest(`/admin/units/${editingUnit.id}`, {
        method: 'PATCH',
        body: {
          trackSlug: editingUnit.trackSlug,
          title: editingUnit.title.trim(),
          slug: editingUnit.slug.trim().toLowerCase(),
          description: editingUnit.description.trim(),
          order: editingUnit.order,
          status: editingUnit.status,
        },
      });
      setEditingUnit(null);
      setFeedback('تم حفظ تعديلات الوحدة.');
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحديث الوحدة',
      );
    }
  };

  const handleReorderUnits = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= units.length) return;
    const reordered = [...units];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    setUnits(reordered);
    await apiRequest('/admin/units/reorder', {
      method: 'PATCH',
      body: { orderedIds: reordered.map((u) => u.id) },
    });
    setFeedback('تم تحديث ترتيب الوحدات.');
  };

  const handleDeleteUnit = (unit: AdminUnit) => {
    setConfirmAction({
      title: `حذف الوحدة: ${unit.title}`,
      message:
        'هل أنت متأكد من حذف هذه الوحدة؟ يُنصح بأرشفة الوحدة بدلاً من حذفها إذا كانت جزءاً من المسار.',
      confirmLabel: 'حذف الوحدة',
      onConfirm: async () => {
        try {
          await apiRequest(`/admin/units/${unit.id}`, { method: 'DELETE' });
          setFeedback('تم حذف الوحدة.');
          await loadAll();
        } catch (err) {
          setError(
            err instanceof ApiClientError ? err.message : 'تعذر حذف الوحدة',
          );
        }
      },
      secondaryLabel: 'أرشفة بدلاً من الحذف',
      onSecondary: async () => {
        await apiRequest(`/admin/units/${unit.id}`, {
          method: 'PATCH',
          body: { status: 'archived' },
        });
        setFeedback('تمت أرشفة الوحدة بأمان.');
        await loadAll();
      },
    });
  };

  const handleCreateLesson = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedUnitId) return;
    setError(null);
    try {
      const parentUnit = units.find((u) => u.id === selectedUnitId);
      const unitLessons = lessons.filter((l) => l.unitId === selectedUnitId);
      await apiRequest('/admin/lessons', {
        method: 'POST',
        body: {
          trackSlug: parentUnit?.trackSlug || 'cpp-core',
          unitId: selectedUnitId,
          title: newLessonTitle.trim(),
          slug: newLessonSlug.trim().toLowerCase(),
          order: unitLessons.length + 1,
          status: 'draft',
        },
      });
      setNewLessonTitle('');
      setNewLessonSlug('');
      setFeedback('تم إنشاء الدرس بنجاح (حالة مسودة حتى تنشره).');
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر إنشاء الدرس',
      );
    }
  };

  const handleReorderLessons = async (
    unitLessons: AdminLesson[],
    index: number,
    direction: -1 | 1,
  ) => {
    const target = index + direction;
    if (target < 0 || target >= unitLessons.length) return;
    const reordered = [...unitLessons];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    await apiRequest('/admin/lessons/reorder', {
      method: 'PATCH',
      body: { orderedIds: reordered.map((l) => l.id) },
    });
    setFeedback('تم تحديث ترتيب الدروس.');
    await loadAll();
  };

  const handleDeleteLesson = (lesson: AdminLesson) => {
    setConfirmAction({
      title: `حذف أو أرشفة الدرس: ${lesson.title}`,
      message:
        'في حال وجود تقدم أو محاولات طلاب في هذا الدرس، يُنصح بأرشفته للحفاظ على سجل الطلاب.',
      confirmLabel: 'محاولة الحذف',
      onConfirm: async () => {
        try {
          await apiRequest(`/admin/lessons/${lesson.id}`, { method: 'DELETE' });
          setFeedback('تم حذف الدرس.');
          await loadAll();
        } catch (err) {
          if (
            err instanceof ApiClientError &&
            err.code === 'LESSON_HAS_STUDENT_DATA'
          ) {
            setConfirmAction({
              title: 'الدرس مرتبط بتقدم طلاب!',
              message:
                'يحتوي هذا الدرس على سجلات تقدم أو اختبارات طلاب. اختر أرشفة الدرس لإخفائه دون مسح تاريخ الطلاب، أو أكد الحذف النهائي.',
              confirmLabel: 'تأكيد الحذف النهائي (force)',
              onConfirm: async () => {
                await apiRequest(`/admin/lessons/${lesson.id}?force=true`, {
                  method: 'DELETE',
                });
                setFeedback('تم الحذف النهائي للدرس.');
                await loadAll();
              },
              secondaryLabel: 'أرشفة الدرس بأمان',
              onSecondary: async () => {
                await apiRequest(`/admin/lessons/${lesson.id}`, {
                  method: 'PATCH',
                  body: { status: 'archived' },
                });
                setFeedback('تمت أرشفة الدرس مع الحفاظ على سجل الطلاب.');
                await loadAll();
              },
            });
            return;
          }
          setError(
            err instanceof ApiClientError ? err.message : 'تعذر حذف الدرس',
          );
        }
      },
      secondaryLabel: 'أرشفة بدلاً من الحذف',
      onSecondary: async () => {
        await apiRequest(`/admin/lessons/${lesson.id}`, {
          method: 'PATCH',
          body: { status: 'archived' },
        });
        setFeedback('تمت أرشفة الدرس.');
        await loadAll();
      },
    });
  };

  const openProjectEditor = (proj: AdminProject | null) => {
    setEditingProject(proj);
    setShowNewProjectForm(!proj);
    if (proj) {
      setProjTitle(proj.title);
      setProjSlug(proj.slug);
      setProjDesc(proj.description);
      setProjGoal(proj.goalAr);
      setProjSkillsText(proj.skills.join(', '));
      setProjReqText(proj.requirements.join('\n'));
      setProjCriteriaText(proj.acceptanceCriteria.join('\n'));
      setProjStatus(proj.status);
    } else {
      setProjTitle('');
      setProjSlug('');
      setProjDesc('');
      setProjGoal('');
      setProjSkillsText('Functions, Loops, Structs');
      setProjReqText('');
      setProjCriteriaText('');
      setProjStatus('draft');
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      title: projTitle.trim(),
      slug: projSlug.trim().toLowerCase(),
      description: projDesc.trim(),
      goalAr: projGoal.trim() || projDesc.trim(),
      skills: projSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: projReqText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      acceptanceCriteria: projCriteriaText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      status: projStatus,
    };

    try {
      if (editingProject) {
        await apiRequest(`/admin/projects/${editingProject.id}`, {
          method: 'PATCH',
          body: payload,
        });
        setFeedback('تم تحديث المشروع الختامي بنجاح.');
      } else {
        await apiRequest('/admin/projects', {
          method: 'POST',
          body: payload,
        });
        setFeedback('تم إنشاء المشروع الختامي بنجاح.');
      }
      setEditingProject(null);
      setShowNewProjectForm(false);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر حفظ المشروع',
      );
    }
  };

  const handleInspectStudent = async (studentId: string) => {
    try {
      const detail = await apiRequest<StudentDetailResponse>(
        `/admin/students/${studentId}`,
      );
      setSelectedStudentDetail(detail);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'تعذر تحميل تفاصيل الطالب',
      );
    }
  };

  const handleToggleStudentStatus = (student: AdminStudent) => {
    const next = student.status === 'active' ? 'disabled' : 'active';
    setConfirmAction({
      title:
        next === 'disabled'
          ? `تعطيل حساب الطالب: ${student.name}`
          : `إعادة تفعيل حساب: ${student.name}`,
      message:
        next === 'disabled'
          ? 'سيتم إبطال جميع جلسات الطالب ومنعه من الدخول حتى يُعاد تفعيله.'
          : 'سيتم السماح للطالب بتسجيل الدخول مجدداً.',
      confirmLabel: next === 'disabled' ? 'تأكيد التعطيل' : 'تأكيد التفعيل',
      onConfirm: async () => {
        await apiRequest(`/admin/students/${student.id}/status`, {
          method: 'PATCH',
          body: { status: next },
        });
        await loadStudents(studentSearch, studentPage);
        setFeedback('تم تحديث حالة حساب الطالب.');
      },
    });
  };

  if (editingLessonId) {
    return (
      <AdminLessonEditor
        key={`${editingLessonId}-${editorInitialTab}`}
        lessonId={editingLessonId}
        initialTab={editorInitialTab}
        onBack={() => setEditingLessonId(null)}
        onUpdated={() => void loadAll()}
      />
    );
  }

  if (isLoading && !overview) {
    return <LoadingState message="جاري تحميل لوحة تحكم الإدارة..." />;
  }

  const filteredUnits =
    trackFilter === 'all'
      ? units
      : units.filter((u) => (u.trackSlug || 'cpp-core') === trackFilter);

  const unitLessons = lessons.filter((l) => l.unitId === selectedUnitId);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-mint)]">
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>لوحة تحكم المعلم والإدارة (CMS)</span>
          </p>
          <h1 className="text-[26px] font-bold text-[var(--text-primary)]">
            إدارة المنصة والمناهج
          </h1>
        </div>
      </header>

      {/* Simplified 8-section Admin Navigation */}
      <nav
        aria-label="أقسام لوحة الإدارة"
        className="flex flex-wrap gap-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-card)] p-2"
      >
        {[
          { id: 'overview', label: 'نظرة عامة', icon: Layers },
          { id: 'units', label: 'المسارات والوحدات', icon: Layers },
          { id: 'lessons', label: 'الدروس', icon: BookOpen },
          { id: 'quizzes', label: 'التمارين والاختبارات', icon: CheckSquare },
          { id: 'media', label: 'الفيديو والوسائط', icon: Film },
          { id: 'projects', label: 'المشاريع الختامية', icon: Edit3 },
          { id: 'students', label: 'الطلاب', icon: Users },
          { id: 'settings', label: 'الإعدادات', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id as AdminSection)}
              className={[
                'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold cursor-pointer transition-colors',
                section === t.id
                  ? 'bg-[var(--color-mint)] text-[#0A1021]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Confirmation Dialog */}
      {confirmAction ? (
        <Card
          variant="elevated"
          role="dialog"
          aria-modal="true"
          className="p-5 border-[var(--color-warning)]/60 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-[var(--color-warning)]">
                {confirmAction.title}
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                {confirmAction.message}
              </p>
            </div>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => setConfirmAction(null)}
              className="p-1 text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="blue"
              className="min-h-[36px] py-1.5 px-4 text-[12px] bg-[#F07883]/20 text-[var(--color-error)]"
              onClick={async () => {
                const fn = confirmAction.onConfirm;
                setConfirmAction(null);
                await fn();
              }}
            >
              {confirmAction.confirmLabel}
            </Button>
            {confirmAction.secondaryLabel && confirmAction.onSecondary ? (
              <Button
                variant="mint"
                className="min-h-[36px] py-1.5 px-4 text-[12px]"
                onClick={async () => {
                  const fn = confirmAction.onSecondary!;
                  setConfirmAction(null);
                  await fn();
                }}
              >
                <span className="inline-flex items-center gap-1">
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{confirmAction.secondaryLabel}</span>
                </span>
              </Button>
            ) : null}
            <Button
              variant="outline"
              className="min-h-[36px] py-1.5 px-4 text-[12px]"
              onClick={() => setConfirmAction(null)}
            >
              إلغاء
            </Button>
          </div>
        </Card>
      ) : null}

      {error ? <ErrorState message={error} onRetry={() => void loadAll()} /> : null}
      {feedback ? (
        <div
          role="status"
          className="rounded-2xl border border-[var(--color-mint)]/50 bg-[var(--color-mint-soft)] px-4 py-3 text-[14px] text-[var(--color-mint)]"
        >
          {feedback}
        </div>
      ) : null}

      {/* 1. Overview */}
      {section === 'overview' && overview ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'الطلاب المسجلون', value: overview.metrics.studentCount },
              { label: 'الوحدات التعليمية', value: overview.metrics.unitCount },
              {
                label: 'الدروس المنشورة',
                value: overview.metrics.publishedLessons,
              },
              { label: 'الاختبارات والبوابات', value: overview.metrics.quizCount },
            ].map((stat) => (
              <Card key={stat.label} variant="surface" className="p-4">
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {stat.label}
                </p>
                <p className="mt-1 text-[24px] font-bold text-[var(--color-mint)] tabular-nums">
                  {stat.value}
                </p>
              </Card>
            ))}
          </div>

          <Card variant="surface" className="p-5 space-y-2">
            <h2 className="text-[16px] font-bold">دليل العمل السريع للمعلم</h2>
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              1. أنشئ وحدة ضمن المسار من تبويب «المسارات والوحدات» ← 2. أضف درساً من «الدروس» ← 3. افتح «تحرير المحتوى» لإضافة الشرح والأنيميشن المرئي والاختبار أو الفيديو ← 4. عاين الدرس ثم غيّر حالته إلى منشور.
            </p>
          </Card>

          <Card variant="surface" className="p-5 space-y-3">
            <h2 className="text-[16px] font-bold">أحدث العمليات المسجلة</h2>
            {overview.recentLogs.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                لا توجد عمليات مسجلة بعد.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
                  >
                    <span className="font-code text-[var(--color-mint)]">
                      {log.action}
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      {log.entityType}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {/* 2. Tracks & Units */}
      {section === 'units' ? (
        <div className="space-y-5">
          {/* Tracks summary */}
          <div className="grid gap-3 sm:grid-cols-2">
            {tracks.map((tr) => (
              <Card key={tr.id} variant="elevated" className="p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[15px]">{tr.titleAr}</span>
                  <span className="text-[12px] text-[var(--color-mint)] ltr-inline">
                    {tr.slug}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  {tr.description}
                </p>
              </Card>
            ))}
          </div>

          {/* Unit Edit Drawer/Form */}
          {editingUnit ? (
            <Card
              variant="elevated"
              className="p-5 space-y-4 border-[var(--color-mint)]/45"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-bold">
                  تعديل الوحدة: {editingUnit.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
                  className="text-[12px] text-[var(--text-secondary)] hover:text-white cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
              <form
                onSubmit={(e) => void handleSaveEditedUnit(e)}
                className="grid gap-3 sm:grid-cols-2"
              >
                <div>
                  <label
                    htmlFor="edit-unit-title"
                    className="block text-[12px] text-[var(--text-secondary)] mb-1"
                  >
                    اسم الوحدة
                  </label>
                  <input
                    id="edit-unit-title"
                    type="text"
                    required
                    value={editingUnit.title}
                    onChange={(e) =>
                      setEditingUnit({ ...editingUnit, title: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-unit-track"
                    className="block text-[12px] text-[var(--text-secondary)] mb-1"
                  >
                    المسار
                  </label>
                  <select
                    id="edit-unit-track"
                    value={editingUnit.trackSlug}
                    onChange={(e) =>
                      setEditingUnit({
                        ...editingUnit,
                        trackSlug: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px]"
                  >
                    {tracks.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.titleAr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="edit-unit-status"
                    className="block text-[12px] text-[var(--text-secondary)] mb-1"
                  >
                    الحالة
                  </label>
                  <select
                    id="edit-unit-status"
                    value={editingUnit.status}
                    onChange={(e) =>
                      setEditingUnit({
                        ...editingUnit,
                        status: e.target.value as ContentStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px]"
                  >
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                    <option value="archived">مؤرشف</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="edit-unit-desc"
                    className="block text-[12px] text-[var(--text-secondary)] mb-1"
                  >
                    الوصف
                  </label>
                  <input
                    id="edit-unit-desc"
                    type="text"
                    value={editingUnit.description}
                    onChange={(e) =>
                      setEditingUnit({
                        ...editingUnit,
                        description: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[14px]"
                  />
                </div>
                <div className="sm:col-span-2 flex gap-2">
                  <Button type="submit" variant="mint">
                    حفظ تعديلات الوحدة
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingUnit(null)}
                  >
                    إلغاء
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          <Card variant="surface" className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold">
                الوحدات التعليمية ({filteredUnits.length})
              </h2>
              <select
                aria-label="تصفية الوحدات حسب المسار"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px]"
              >
                <option value="all">جميع المسارات</option>
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.titleAr}
                  </option>
                ))}
              </select>
            </div>

            <form
              onSubmit={(e) => void handleCreateUnit(e)}
              className="grid gap-2 sm:grid-cols-5"
            >
              <select
                aria-label="مسار الوحدة الجديدة"
                value={newUnitTrack}
                onChange={(e) => setNewUnitTrack(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
              >
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.titleAr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="اسم الوحدة الجديدة"
                value={newUnitTitle}
                onChange={(e) => setNewUnitTitle(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
              />
              <input
                type="text"
                dir="ltr"
                required
                placeholder="unit-slug"
                value={newUnitSlug}
                onChange={(e) => setNewUnitSlug(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
              />
              <input
                type="text"
                placeholder="وصف مختصر"
                value={newUnitDesc}
                onChange={(e) => setNewUnitDesc(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
              />
              <Button
                type="submit"
                variant="mint"
                className="min-h-[40px] py-2 text-[13px]"
              >
                <span className="inline-flex items-center gap-1">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>إضافة وحدة</span>
                </span>
              </Button>
            </form>

            <div className="space-y-2">
              {filteredUnits.map((u, idx) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                >
                  <div>
                    <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] text-[var(--color-mint)] ml-2">
                      {u.trackSlug}
                    </span>
                    <span className="ltr-inline font-bold text-[14px]">
                      {u.order}. {u.title}
                    </span>
                    <span className="mr-2 text-[12px] text-[var(--text-secondary)]">
                      ({u.lessonsCount} دروس • {u.status})
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="تحريك لأعلى"
                      onClick={() => void handleReorderUnits(idx, -1)}
                      className="p-1.5 rounded-lg hover:bg-black/20 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="تحريك لأسفل"
                      onClick={() => void handleReorderUnits(idx, 1)}
                      className="p-1.5 rounded-lg hover:bg-black/20 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <Button
                      variant="outline"
                      className="min-h-[32px] py-1 px-2.5 text-[12px]"
                      onClick={() => setEditingUnit(u)}
                    >
                      تعديل
                    </Button>
                    <Button
                      variant="blue"
                      className="min-h-[32px] py-1 px-2.5 text-[12px]"
                      onClick={() => {
                        setSelectedUnitId(u.id);
                        setSection('lessons');
                      }}
                    >
                      عرض الدروس
                    </Button>
                    <button
                      type="button"
                      aria-label="حذف الوحدة"
                      onClick={() => handleDeleteUnit(u)}
                      className="p-1.5 text-[var(--color-error)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {/* 3. Lessons */}
      {section === 'lessons' ? (
        <Card variant="surface" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold">
              دروس الوحدة ({unitLessons.length})
            </h2>
            <select
              aria-label="اختر الوحدة"
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  [{u.trackSlug}] {u.order}. {u.title}
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={(e) => void handleCreateLesson(e)}
            className="grid gap-2 sm:grid-cols-3"
          >
            <input
              type="text"
              required
              placeholder="عنوان الدرس الجديد"
              value={newLessonTitle}
              onChange={(e) => setNewLessonTitle(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
            />
            <input
              type="text"
              dir="ltr"
              required
              placeholder="lesson-slug"
              value={newLessonSlug}
              onChange={(e) => setNewLessonSlug(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
            />
            <Button
              type="submit"
              variant="mint"
              className="min-h-[40px] py-2 text-[13px]"
            >
              + إضافة درس للوحدة
            </Button>
          </form>

          <div className="space-y-2">
            {unitLessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
              >
                <div>
                  <span className="ltr-inline font-semibold text-[14px]">
                    {lesson.order}. {lesson.title}
                  </span>
                  <div className="text-[12px] text-[var(--text-secondary)]">
                    {lesson.hasVideo ? 'فيديو ✓' : 'بدون فيديو'} •{' '}
                    {lesson.animationCount} أنيميشن • {lesson.practiceCount}{' '}
                    تمارين • {lesson.questionsCount} أسئلة اختبار
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="أعلى"
                    onClick={() =>
                      void handleReorderLessons(unitLessons, idx, -1)
                    }
                    className="p-1.5 rounded-lg hover:bg-black/20 cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="أسفل"
                    onClick={() =>
                      void handleReorderLessons(unitLessons, idx, 1)
                    }
                    className="p-1.5 rounded-lg hover:bg-black/20 cursor-pointer"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <select
                    aria-label="حالة الدرس"
                    value={lesson.status}
                    onChange={async (e) => {
                      await apiRequest(`/admin/lessons/${lesson.id}`, {
                        method: 'PATCH',
                        body: { status: e.target.value },
                      });
                      await loadAll();
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-[12px]"
                  >
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                    <option value="archived">مؤرشف</option>
                  </select>

                  <Button
                    variant="blue"
                    className="min-h-[34px] py-1 px-3 text-[12px]"
                    onClick={() => {
                      setEditorInitialTab('content');
                      setEditingLessonId(lesson.id);
                    }}
                  >
                    تحرير الدرس
                  </Button>

                  <button
                    type="button"
                    aria-label="حذف الدرس"
                    onClick={() => handleDeleteLesson(lesson)}
                    className="p-1.5 text-[var(--color-error)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* 4. Quizzes Overview */}
      {section === 'quizzes' ? (
        <Card variant="surface" className="p-5 space-y-4">
          <h2 className="text-[17px] font-bold">
            إدارة التمارين والاختبارات عبر الدروس ({lessons.length})
          </h2>
          <div className="space-y-2">
            {lessons.map((lesson) => (
              <div
                key={lesson.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] p-3 text-[13px]"
              >
                <div>
                  <span className="font-semibold ltr-inline">
                    {lesson.lessonNumber}. {lesson.title}
                  </span>
                  <span className="mr-3 text-[var(--color-mint)]">
                    {lesson.questionsCount} أسئلة · {lesson.practiceCount} تمارين عملية
                  </span>
                </div>
                <Button
                  variant="outline"
                  className="min-h-[34px] py-1 px-3 text-[12px]"
                  onClick={() => {
                    setEditorInitialTab('quiz');
                    setEditingLessonId(lesson.id);
                  }}
                >
                  تحرير الأسئلة
                </Button>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* 5. Video & Media Library */}
      {section === 'media' ? (
        <Card variant="surface" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-bold">
              مكتبة الفيديوهات والوسائط ({mediaAssets.length})
            </h2>
            <span className="text-[12px] text-[var(--text-secondary)]">
              لإضافة فيديو لدرس معين، افتح «الدروس» ← «تحرير الدرس» ← «الفيديو والمكتبة»
            </span>
          </div>

          {mediaAssets.length === 0 ? (
            <p className="text-[14px] text-[var(--text-secondary)]">
              لا توجد فيديوهات مرفوعة بعد. يمكنك رفع فيديو أو ربط رابط خارجي من داخل محرر أي درس.
            </p>
          ) : (
            <div className="space-y-2">
              {mediaAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{asset.title}</p>
                    <p className="text-[12px] text-[var(--text-secondary)] ltr-inline truncate max-w-md">
                      [{asset.provider}] {asset.url}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="حذف الفيديو"
                    onClick={() =>
                      setConfirmAction({
                        title: `حذف الفيديو: ${asset.title}`,
                        message:
                          'سيتم حذف الفيديو وفصله عن أي درس مرتبط به.',
                        confirmLabel: 'حذف الفيديو',
                        onConfirm: async () => {
                          await apiRequest(`/admin/media/${asset.id}`, {
                            method: 'DELETE',
                          });
                          setFeedback('تم حذف ملف الفيديو.');
                          await loadAll();
                        },
                      })
                    }
                    className="p-1.5 text-[var(--color-error)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* 6. Capstone Projects Editor & Creator */}
      {section === 'projects' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold">
              المشاريع الختامية ({projects.length})
            </h2>
            <Button
              variant="mint"
              className="min-h-[38px] py-1.5 px-4 text-[13px]"
              onClick={() => openProjectEditor(null)}
            >
              + مشروع ختامي جديد
            </Button>
          </div>

          {editingProject || showNewProjectForm ? (
            <Card
              variant="elevated"
              className="p-5 space-y-4 border-[var(--color-mint)]/45"
            >
              <h3 className="text-[16px] font-bold">
                {editingProject
                  ? `تحرير مشروع: ${editingProject.title}`
                  : 'إضافة مشروع ختامي جديد'}
              </h3>
              <form
                onSubmit={(e) => void handleSaveProject(e)}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="عنوان المشروع"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    required
                    disabled={Boolean(editingProject)}
                    placeholder="project-slug"
                    value={projSlug}
                    onChange={(e) => setProjSlug(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                  />
                  <select
                    value={projStatus}
                    onChange={(e) =>
                      setProjStatus(e.target.value as ContentStatus)
                    }
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                  >
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                    <option value="archived">مؤرشف</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="وصف المشروع..."
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                />
                <input
                  type="text"
                  placeholder="المهارات (افصل بينها بفاصلة إنجليزية , )"
                  value={projSkillsText}
                  onChange={(e) => setProjSkillsText(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <textarea
                    rows={4}
                    placeholder="المتطلبات (سطر لكل متطلب)"
                    value={projReqText}
                    onChange={(e) => setProjReqText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                  />
                  <textarea
                    rows={4}
                    placeholder="معايير القبول والتقييم (سطر لكل معيار)"
                    value={projCriteriaText}
                    onChange={(e) => setProjCriteriaText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-[13px]"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" variant="mint">
                    حفظ المشروع
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingProject(null);
                      setShowNewProjectForm(false);
                    }}
                  >
                    إلغاء
                  </Button>
                </div>
              </form>
            </Card>
          ) : null}

          <div className="space-y-3">
            {projects.map((p) => (
              <Card
                key={p.id}
                variant="surface"
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <h3 className="ltr-inline font-bold text-[16px]">
                    #{p.itemNumber} {p.title}
                  </h3>
                  <p className="text-[13px] text-[var(--text-secondary)]">
                    {p.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    className="min-h-[36px] py-1 px-3 text-[12px]"
                    onClick={() => openProjectEditor(p)}
                  >
                    تعديل المشروع
                  </Button>
                  <select
                    aria-label={`حالة مشروع ${p.title}`}
                    value={p.status}
                    onChange={async (e) => {
                      await apiRequest(`/admin/projects/${p.id}`, {
                        method: 'PATCH',
                        body: { status: e.target.value },
                      });
                      await loadAll();
                    }}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
                  >
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                    <option value="archived">مؤرشف</option>
                  </select>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* 7. Students List, Detail Inspection & Pagination */}
      {section === 'students' ? (
        <div className="space-y-4">
          <Card variant="surface" className="p-5 space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
              <Search
                className="h-4 w-4 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="بحث عن طالب"
                placeholder="ابحث بالاسم أو البريد..."
                value={studentSearch}
                onChange={(e) => {
                  setStudentPage(1);
                  setStudentSearch(e.target.value);
                }}
                className="w-full bg-transparent text-[14px] outline-none"
              />
            </div>

            <div className="space-y-2">
              {students.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-elevated)] p-3"
                >
                  <div>
                    <p className="font-semibold text-[14px]">{st.name}</p>
                    <p className="text-[12px] text-[var(--text-secondary)] ltr-inline">
                      {st.email}
                    </p>
                    <p className="text-[12px] text-[var(--color-mint)]">
                      الدروس المكتملة: {st.completedLessons}/{st.totalLessons} •
                      محاولات الاختبار: {st.quizAttemptsCount}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="blue"
                      className="min-h-[36px] py-1 px-3 text-[12px]"
                      onClick={() => void handleInspectStudent(st.id)}
                    >
                      تفاصيل التقدم
                    </Button>
                    <Button
                      variant="outline"
                      className="min-h-[36px] py-1 px-3 text-[12px]"
                      onClick={() => handleToggleStudentStatus(st)}
                    >
                      {st.status === 'active' ? 'تعطيل' : 'تفعيل'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {studentPagination.totalPages > 1 ? (
              <div className="flex items-center justify-between pt-2 text-[13px]">
                <Button
                  variant="outline"
                  disabled={studentPage <= 1}
                  className="min-h-[34px] py-1 px-3 text-[12px]"
                  onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                >
                  السابق
                </Button>
                <span className="text-[var(--text-secondary)]">
                  صفحة {studentPagination.page} من {studentPagination.totalPages} (
                  {studentPagination.total} طالب)
                </span>
                <Button
                  variant="outline"
                  disabled={studentPage >= studentPagination.totalPages}
                  className="min-h-[34px] py-1 px-3 text-[12px]"
                  onClick={() => setStudentPage((p) => p + 1)}
                >
                  التالي
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Student Detail Modal/Card */}
          {selectedStudentDetail ? (
            <Card
              variant="elevated"
              className="p-5 space-y-4 border-[var(--color-mint)]/45"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[17px] font-bold">
                    تقدم الطالب: {selectedStudentDetail.student.name}
                  </h3>
                  <p className="text-[12px] text-[var(--text-secondary)] ltr-inline">
                    {selectedStudentDetail.student.email}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="min-h-[34px] py-1 px-3 text-[12px]"
                  onClick={() => setSelectedStudentDetail(null)}
                >
                  إغلاق
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-2 text-[13px]">
                <div className="space-y-2">
                  <p className="font-semibold text-[var(--color-mint)]">
                    الدروس المسجلة ({selectedStudentDetail.progress.length})
                  </p>
                  {selectedStudentDetail.progress.slice(0, 8).map((pr) => (
                    <div
                      key={pr.lessonId}
                      className="flex justify-between rounded-lg bg-[var(--bg-card)] px-3 py-1.5"
                    >
                      <span className="ltr-inline truncate">
                        {pr.lessonTitle}
                      </span>
                      <span className="text-[var(--color-mint)]">
                        {pr.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-[var(--color-mint)]">
                    أحدث نتائج الاختبارات (
                    {selectedStudentDetail.recentAttempts.length})
                  </p>
                  {selectedStudentDetail.recentAttempts.slice(0, 8).map((att) => (
                    <div
                      key={att.id}
                      className="flex justify-between rounded-lg bg-[var(--bg-card)] px-3 py-1.5"
                    >
                      <span className="ltr-inline truncate">
                        {att.lessonTitle}
                      </span>
                      <span
                        className={
                          att.passed
                            ? 'text-[var(--color-mint)]'
                            : 'text-[var(--color-error)]'
                        }
                      >
                        {att.score}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* 8. Settings, Contact & WhatsApp Management */}
      {section === 'settings' && overview ? (
        <div className="space-y-5">
          {/* Admin-managed Contact & WhatsApp Form */}
          <Card variant="surface" className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MessageCircle
                className="h-5 w-5 text-[var(--color-mint)]"
                aria-hidden="true"
              />
              <h2 className="text-[17px] font-bold">
                إعدادات التواصل والواتساب (Contact & WhatsApp)
              </h2>
            </div>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              تظهر هذه البيانات ديناميكياً في الفوتر وصفحة «تواصل معنا» وزر الواتساب
              العائم. عند ترك رقم الواتساب فارغاً يختفي زر الواتساب تلقائياً دون عرض أي
              رقم وهمي.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSavingSettings(true);
                setError(null);
                setFeedback(null);
                try {
                  const res = await apiRequest<{
                    settings: {
                      contactPhone: string;
                      whatsappNumber: string;
                      contactEmail: string;
                      whatsappDefaultMessage: string;
                    };
                  }>('/admin/settings/contact', {
                    method: 'PUT',
                    body: {
                      contactPhone: contactPhoneInput,
                      whatsappNumber: whatsappNumberInput,
                      contactEmail: contactEmailInput,
                      whatsappDefaultMessage: whatsappMessageInput,
                      socialLinks: {
                        github: githubSocialInput,
                        youtube: youtubeSocialInput,
                      },
                    },
                  });
                  setContactPhoneInput(res.settings.contactPhone);
                  setWhatsappNumberInput(res.settings.whatsappNumber);
                  await refreshSettings();
                  setFeedback('تم حفظ إعدادات التواصل وتحديث الموقع مباشرة.');
                } catch (err) {
                  if (err instanceof ApiClientError) {
                    const details = err.details as
                      | { fieldErrors?: Record<string, string[] | undefined> }
                      | undefined;
                    const firstFieldMsg = details?.fieldErrors
                      ? Object.values(details.fieldErrors).flat().find(Boolean)
                      : undefined;
                    setError(firstFieldMsg || err.message);
                  } else {
                    setError('تعذر حفظ إعدادات التواصل');
                  }
                } finally {
                  setIsSavingSettings(false);
                }
              }}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-contact-phone"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[var(--color-mint)]" aria-hidden="true" />
                    <span>رقم الهاتف العام</span>
                  </label>
                  <input
                    id="admin-contact-phone"
                    type="tel"
                    dir="ltr"
                    value={contactPhoneInput}
                    onChange={(e) => setContactPhoneInput(e.target.value)}
                    placeholder="+2010xxxxxxxx"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-whatsapp-number"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" aria-hidden="true" />
                    <span>رقم الواتساب (بالرمز الدولي)</span>
                  </label>
                  <input
                    id="admin-whatsapp-number"
                    type="tel"
                    dir="ltr"
                    value={whatsappNumberInput}
                    onChange={(e) => setWhatsappNumberInput(e.target.value)}
                    placeholder="+2010xxxxxxxx"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-contact-email"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--color-mint)]" aria-hidden="true" />
                    <span>البريد الإلكتروني للتواصل (اختياري)</span>
                  </label>
                  <input
                    id="admin-contact-email"
                    type="email"
                    dir="ltr"
                    value={contactEmailInput}
                    onChange={(e) => setContactEmailInput(e.target.value)}
                    placeholder="hello@telva.example"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-wa-default-msg"
                    className="block text-[13px] font-medium text-[var(--text-primary)]"
                  >
                    رسالة واتساب الافتراضية (اختياري)
                  </label>
                  <input
                    id="admin-wa-default-msg"
                    type="text"
                    value={whatsappMessageInput}
                    onChange={(e) => setWhatsappMessageInput(e.target.value)}
                    placeholder="مرحباً TELVA، لدي استفسار بخصوص المسارات"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-social-github"
                    className="block text-[12px] text-[var(--text-secondary)]"
                  >
                    رابط GitHub (اختياري)
                  </label>
                  <input
                    id="admin-social-github"
                    type="url"
                    dir="ltr"
                    value={githubSocialInput}
                    onChange={(e) => setGithubSocialInput(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-social-youtube"
                    className="block text-[12px] text-[var(--text-secondary)]"
                  >
                    رابط YouTube (اختياري)
                  </label>
                  <input
                    id="admin-social-youtube"
                    type="url"
                    dir="ltr"
                    value={youtubeSocialInput}
                    onChange={(e) => setYoutubeSocialInput(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              <Button type="submit" variant="mint" isLoading={isSavingSettings}>
                <span className="inline-flex items-center gap-2">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>حفظ إعدادات التواصل</span>
                </span>
              </Button>
            </form>
          </Card>

          {/* Contact Messages Inbox */}
          <Card variant="surface" className="p-5 space-y-3">
            <h2 className="text-[17px] font-bold">
              رسائل صفحة تواصل معنا ({contactMessages.length})
            </h2>
            {contactMessages.length === 0 ? (
              <p className="text-[13px] text-[var(--text-secondary)]">
                لا توجد رسائل واردة من نموذج التواصل حتى الآن.
              </p>
            ) : (
              <div className="space-y-2.5">
                {contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2 text-[13px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{msg.name}</span> ·{' '}
                        <span dir="ltr" className="ltr-inline text-[var(--text-secondary)]">
                          {msg.email}
                        </span>
                        {msg.phone ? (
                          <span dir="ltr" className="mr-2 ltr-inline text-[var(--color-mint)]">
                            {msg.phone}
                          </span>
                        ) : null}
                      </div>
                      {msg.status === 'new' ? (
                        <Button
                          variant="outline"
                          className="min-h-[30px] py-1 px-2.5 text-[11px]"
                          onClick={async () => {
                            await apiRequest(`/admin/contact-messages/${msg.id}`, {
                              method: 'PATCH',
                              body: { status: 'reviewed' },
                            });
                            setContactMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id ? { ...m, status: 'reviewed' } : m,
                              ),
                            );
                          }}
                        >
                          تحديد كمقروء
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--color-mint)]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>تمت المراجعة</span>
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {msg.subject}
                    </p>
                    <p className="text-[var(--text-secondary)]">{msg.message}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Cloud Integrations Status */}
          <Card variant="surface" className="p-5 space-y-4">
            <h2 className="text-[17px] font-bold">
              حالة التكاملات والإعدادات السحابية
            </h2>
            <div className="space-y-2.5 text-[14px]">
              <p className="text-[var(--text-secondary)]">
                Cloudinary Video Storage:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {overview.integrations.cloudinaryConfigured
                    ? 'مُهيأ ومتصل'
                    : 'بانتظار مفاتيح CLOUDINARY_* في البيئة'}
                </span>
              </p>
              <p className="text-[var(--text-secondary)]">
                Judge0 C++ Sandbox:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {overview.integrations.judge0Configured
                    ? 'مُهيأ ومتصل (C++17)'
                    : 'يعمل حالياً بوضع المحاكاة التجريبي (Mock Mode)'}
                </span>
              </p>
              <p className="text-[13px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
                يُرجى مراجعة ملف{' '}
                <code className="ltr-inline">SECURITY_DATA_PROTECTION.md</code> و{' '}
                <code className="ltr-inline">server/.env.example</code> قبل النشر على الإنتاج.
              </p>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
