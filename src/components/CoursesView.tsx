import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardList,
  FileText,
  Layers,
  PlayCircle,
  Plus,
  Search,
  Send,
  Video,
} from 'lucide-react';
import { api } from '../api';
import { AuthUser, CourseItem, LearningMaterial, ModuleItem } from '../types';
import { WorksheetModal } from './WorksheetModal';
import { ProjectModal } from './ProjectModal';
import { QuizModal } from './QuizModal';
import { LkpdVisualDiagram } from './LkpdVisualDiagram';
import { Inf9Bab1InteractiveLab } from './Inf9Bab1InteractiveLab';

interface CoursesViewProps {
  user: AuthUser;
  initialCourseId?: number | null;
  onClearInitialCourse?: () => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({ user, initialCourseId, onClearInitialCourse }) => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [gradeTab, setGradeTab] = useState<number | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(initialCourseId || null);
  const [courseDetail, setCourseDetail] = useState<{
    course: CourseItem & { subject_id: number };
    cp: Array<{ element_name: string; cp_text: string }>;
    tps: Array<{ code: string; semester_code: string; tp_text: string; prerequisite_tp: string }>;
    modules: ModuleItem[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [semesterTab, setSemesterTab] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);

  // Modals & Interactive Visual Book
  const [activeWorksheetId, setActiveWorksheetId] = useState<number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [activeQuizId, setActiveQuizId] = useState<number | null>(null);
  const [showVisualBook, setShowVisualBook] = useState<boolean>(true);

  // Student AI Tutor inside module
  const [aiMode, setAiMode] = useState<'penjelasan' | 'rangkuman' | 'latihan' | 'pembahasan' | 'remedial' | 'pengayaan'>('penjelasan');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Teacher CMS forms
  const [showAddModule, setShowAddModule] = useState(false);
  const [newModTitle, setNewModTitle] = useState('');
  const [newModTp, setNewModTp] = useState('');
  const [newModSem, setNewModSem] = useState<'Ganjil' | 'Genap'>('Ganjil');

  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matCore, setMatCore] = useState('');
  const [matSummary, setMatSummary] = useState('');
  const [matRef, setMatRef] = useState('');
  const [matAttachName, setMatAttachName] = useState('');
  const [matAttachType, setMatAttachType] = useState('PDF');

  const [showAddVideo, setShowAddVideo] = useState(false);
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidType, setVidType] = useState('Penjelasan Konsep');

  const loadCourses = () => {
    setLoading(true);
    const q = gradeTab === 'ALL' ? '' : `?grade=${gradeTab}`;
    api
      .get<{ courses: CourseItem[] }>(`/api/courses${q}`)
      .then((res) => setCourses(res.courses))
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourses();
  }, [gradeTab, user.id]);

  useEffect(() => {
    if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
      onClearInitialCourse?.();
    }
  }, [initialCourseId]);

  const loadCourseDetail = (cid: number) => {
    setDetailLoading(true);
    api
      .get<{
        course: CourseItem & { subject_id: number };
        cp: Array<{ element_name: string; cp_text: string }>;
        tps: Array<{ code: string; semester_code: string; tp_text: string; prerequisite_tp: string }>;
        modules: ModuleItem[];
      }>(`/api/courses/${cid}`)
      .then((res) => {
        setCourseDetail(res);
        const firstInSem = res.modules.find((m) => m.semester_code === semesterTab) || res.modules[0];
        if (firstInSem && !res.modules.some((m) => m.id === selectedModuleId)) {
          setSelectedModuleId(firstInSem.id);
        } else if (firstInSem && !selectedModuleId) {
          setSelectedModuleId(firstInSem.id);
        }
      })
      .catch(() => null)
      .finally(() => setDetailLoading(false));
  };

  useEffect(() => {
    if (selectedCourseId) {
      loadCourseDetail(selectedCourseId);
    }
  }, [selectedCourseId]);

  const canEdit = user.role_code === 'GURU' || user.role_code === 'ADMIN';

  const handleMarkProgress = async (courseId: number, moduleId: number, field: 'material_read' | 'video_watched') => {
    if (user.role_code !== 'SISWA') return;
    await api.post('/api/progress/mark', { course_id: courseId, module_id: moduleId, field });
    loadCourseDetail(courseId);
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseDetail) return;
    await api.post('/api/modules', {
      course_id: courseDetail.course.id,
      semester_code: newModSem,
      chapter_number: courseDetail.modules.length + 1,
      title: newModTitle,
      tp_summary: newModTp,
    });
    setNewModTitle('');
    setNewModTp('');
    setShowAddModule(false);
    loadCourseDetail(courseDetail.course.id);
  };

  const handleCreateMaterial = async (e: React.FormEvent, moduleId: number) => {
    e.preventDefault();
    if (!courseDetail) return;
    await api.post('/api/materials', {
      module_id: moduleId,
      title: matTitle,
      intro: `Pengantar materi ${matTitle} untuk Kelas ${courseDetail.course.grade_level}.`,
      objectives: 'Memahami konsep inti dan mampu mengaplikasikan dalam latihan.',
      core_content: matCore,
      daily_examples: 'Penerapan langsung pada lingkungan sekolah dan rumah.',
      application_examples: 'Contoh penyelesaian bertahap sesuai modul.',
      case_study: 'Studi kasus kontekstual untuk diskusi kelompok.',
      summary: matSummary,
      reflection_prompts: 'Apa hal baru yang kalian pelajari hari ini?',
      references_text: matRef,
      cms_status: 'Dipublikasikan',
      attachment_name: matAttachName || null,
      attachment_type: matAttachName ? matAttachType : null,
    });
    setMatTitle('');
    setMatCore('');
    setMatSummary('');
    setMatRef('');
    setMatAttachName('');
    setShowAddMaterial(false);
    loadCourseDetail(courseDetail.course.id);
  };

  const handleMaterialStatus = async (matId: number, cms_status: string) => {
    if (!courseDetail) return;
    await api.patch(`/api/materials/${matId}/status`, { cms_status });
    loadCourseDetail(courseDetail.course.id);
  };

  const handleAddVideo = async (e: React.FormEvent, moduleId: number) => {
    e.preventDefault();
    if (!courseDetail) return;
    await api.post('/api/videos', {
      module_id: moduleId,
      title: vidTitle,
      video_type: vidType,
      source_provider: 'Unggahan / Tautan Resmi Guru',
      video_url: vidUrl,
      duration_minutes: 10,
      description: `Video ${vidType} yang ditautkan oleh guru pengampu.`,
    });
    setVidTitle('');
    setVidUrl('');
    setShowAddVideo(false);
    loadCourseDetail(courseDetail.course.id);
  };

  const handleAskAi = async (e: React.FormEvent, courseId: number, moduleId: number) => {
    e.preventDefault();
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await api.post<{ reply: string }>('/api/ai/student-assist', {
        course_id: courseId,
        module_id: moduleId,
        mode: aiMode,
        question: aiQuestion || 'Bantu saya memahami materi inti pada bab ini.',
      });
      setAiReply(res.reply);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Gagal menghubungi Asisten AI.');
    } finally {
      setAiLoading(false);
    }
  };

  // COURSE DETAIL WORKSPACE
  if (selectedCourseId) {
    if (detailLoading || !courseDetail) {
      return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
    }

    const { course, cp, tps, modules } = courseDetail;
    const semesterModules = modules.filter((m) => m.semester_code === semesterTab);
    const activeModule = semesterModules.find((m) => m.id === selectedModuleId) || semesterModules[0] || modules[0];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCourseId(null);
              setCourseDetail(null);
              setSelectedModuleId(null);
              setAiReply(null);
            }}
            className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Mata Pelajaran</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddModule(!showAddModule)}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Bab Pembelajaran</span>
            </button>
          )}
        </div>

        {/* Course Identity Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700">
                {course.subject_code} · Kelas {course.grade_level === 7 ? 'VII' : course.grade_level === 8 ? 'VIII' : 'IX'} ({course.class_name}) · {course.category}
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">{course.title}</h1>
              <p className="text-sm text-slate-600 mt-1">Guru Pengampu: {course.teacher_name}</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['Ganjil', 'Genap'] as const).map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => {
                    setSemesterTab(sem);
                    const match = modules.find((m) => m.semester_code === sem);
                    if (match) setSelectedModuleId(match.id);
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    semesterTab === sem ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Semester {sem}
                </button>
              ))}
            </div>
          </div>

          {cp[0] && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
              <p className="font-bold text-slate-900 mb-1">Capaian Pembelajaran ({cp[0].element_name}):</p>
              <p>{cp[0].cp_text}</p>
            </div>
          )}
        </div>

        {showAddModule && (
          <form onSubmit={handleCreateModule} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Buat Bab Pembelajaran Baru</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                required
                value={newModTitle}
                onChange={(e) => setNewModTitle(e.target.value)}
                placeholder="Judul Bab Pembelajaran"
                className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={newModSem}
                onChange={(e) => setNewModSem(e.target.value as 'Ganjil' | 'Genap')}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
              <input
                type="text"
                required
                value={newModTp}
                onChange={(e) => setNewModTp(e.target.value)}
                placeholder="Tujuan Pembelajaran (TP)"
                className="md:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                Simpan Bab
              </button>
              <button type="button" onClick={() => setShowAddModule(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-lg cursor-pointer">
                Batal
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Daftar Bab & ATP */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">Daftar Bab ({semesterTab})</h2>
              {semesterModules.length === 0 ? (
                <p className="text-xs text-slate-500 px-2 py-3">Belum ada bab pada semester {semesterTab}.</p>
              ) : (
                semesterModules.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModuleId(m.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      activeModule?.id === m.id
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : 'bg-white border-transparent hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <p className="text-xs font-mono text-slate-500">
                      Bab {m.chapter_number} · {m.allocation_jp} JP
                    </p>
                    <p className="text-sm font-semibold mt-0.5 leading-snug">{m.title}</p>
                    {m.progress && (
                      <div className="mt-2 w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${m.progress.completion_pct}%` }} />
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tujuan Pembelajaran (ATP)</h3>
              <div className="space-y-2 text-xs text-slate-700">
                {tps
                  .filter((t) => t.semester_code === semesterTab)
                  .map((t) => (
                    <div key={t.code} className="pb-2 border-b border-slate-100 last:border-0">
                      <span className="font-mono font-semibold text-blue-700">{t.code}</span>
                      <p className="mt-0.5">{t.tp_text}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Active Chapter Full Content */}
          <div className="lg:col-span-3 space-y-6">
            {activeModule ? (
              <>
                {/* Identitas Pembelajaran Bab */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono text-slate-500">
                        Bab {activeModule.chapter_number} · Semester {activeModule.semester_code} · Alokasi {activeModule.allocation_jp} JP
                      </p>
                      <h2 className="text-xl font-bold text-slate-900 mt-1">{activeModule.title}</h2>
                    </div>
                    {user.role_code === 'SISWA' && (
                      <button
                        type="button"
                        onClick={() => handleMarkProgress(course.id, activeModule.id, 'material_read')}
                        className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {activeModule.progress?.material_read ? 'Materi Sudah Dipelajari' : 'Tandai Materi Dipelajari'}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div>
                      <span className="font-semibold text-slate-500">Tujuan Pembelajaran:</span>
                      <p className="text-slate-800 mt-0.5">{activeModule.tp_summary}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Materi Prasyarat:</span>
                      <p className="text-slate-800 mt-0.5">{activeModule.prerequisite}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Profil Lulusan:</span>
                      <p className="text-slate-800 mt-0.5">{activeModule.graduate_profile}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Kompetensi Dikembangkan:</span>
                      <p className="text-slate-800 mt-0.5">{activeModule.competencies}</p>
                    </div>
                  </div>
                </div>

                {/* Quick Action Bar: LKPD, Proyek, Kuis */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5 text-blue-700" /> Lembar Kerja (LKPD)
                      </p>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {activeModule.worksheets[0]?.title || 'LKPD Bab'}
                      </p>
                    </div>
                    {activeModule.worksheets[0] && (
                      <button
                        type="button"
                        onClick={() => setActiveWorksheetId(activeModule.worksheets[0].id)}
                        className="w-full py-2 px-3 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Buka LKPD Digital &amp; PDF
                      </button>
                    )}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-emerald-700" /> Praktik &amp; Proyek
                      </p>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {activeModule.projects[0]?.title || 'Proyek Kontekstual'}
                      </p>
                    </div>
                    {activeModule.projects[0] && (
                      <button
                        type="button"
                        onClick={() => setActiveProjectId(activeModule.projects[0].id)}
                        className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Buka Panduan Proyek
                      </button>
                    )}
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                        <PlayCircle className="w-3.5 h-3.5 text-amber-700" /> Asesmen &amp; Latihan
                      </p>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {activeModule.quizzes[0]?.title || 'Asesmen Bab'}
                      </p>
                    </div>
                    {activeModule.quizzes[0] && (
                      <button
                        type="button"
                        onClick={() => setActiveQuizId(activeModule.quizzes[0].id)}
                        className="w-full py-2 px-3 border border-slate-300 hover:bg-slate-50 text-slate-900 text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Mulai / Kelola Asesmen
                      </button>
                    )}
                  </div>
                </div>

                {activeModule.worksheets[0] && (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-blue-700">Visualisasi Pendukung LKPD Bab {activeModule.chapter_number}</p>
                        <h3 className="text-sm font-bold text-slate-900">{activeModule.worksheets[0].title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveWorksheetId(activeModule.worksheets[0].id)}
                        className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Kerjakan LKPD Interaktif
                      </button>
                    </div>
                    <LkpdVisualDiagram
                      compact
                      subjectCode={course.subject_code}
                      subjectName={course.subject_name}
                      title={activeModule.worksheets[0].title}
                      gradeLevel={course.grade_level}
                      chapterNumber={activeModule.chapter_number}
                    />
                  </div>
                )}

                {course.subject_code === 'INF' && course.grade_level === 9 && activeModule.chapter_number === 1 && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-xl px-4 py-3">
                      <div>
                        <p className="text-xs font-mono font-bold uppercase text-[#006aa8]">
                          Buku Teks Visual Interaktif · Bab I
                        </p>
                        <h3 className="text-sm font-extrabold text-[#1d2a5a]">
                          Eksplorasi Peta Konsep, Simulasi Aturan Tree, Graph &amp; Binary Search
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowVisualBook((prev) => !prev)}
                        className="px-3 py-1.5 bg-[#1d2a5a] text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        {showVisualBook ? 'Ringkas Modul Visual' : 'Tampilkan Modul Visual'}
                      </button>
                    </div>
                    {showVisualBook && (
                      <Inf9Bab1InteractiveLab
                        onOpenLkpd={
                          activeModule.worksheets[0]
                            ? () => setActiveWorksheetId(activeModule.worksheets[0].id)
                            : undefined
                        }
                      />
                    )}
                  </div>
                )}

                {/* 14-Part Materials */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-700" />
                      <span>Modul &amp; Materi Pembelajaran Terstruktur (14 Komponen)</span>
                    </h3>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setShowAddMaterial(!showAddMaterial)}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        + Tambah Materi / Unggah Dokumen
                      </button>
                    )}
                  </div>

                  {showAddMaterial && (
                    <form
                      onSubmit={(e) => handleCreateMaterial(e, activeModule.id)}
                      className="bg-white border border-blue-200 rounded-xl p-5 space-y-3"
                    >
                      <h4 className="text-sm font-bold text-slate-900">Tambah Materi Baru / Dokumen Pendukung (PDF/PPT/DOC)</h4>
                      <input
                        type="text"
                        required
                        value={matTitle}
                        onChange={(e) => setMatTitle(e.target.value)}
                        placeholder="Judul Materi Pembelajaran"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <textarea
                        rows={4}
                        required
                        value={matCore}
                        onChange={(e) => setMatCore(e.target.value)}
                        placeholder="Materi inti lengkap yang dapat dipelajari mandiri oleh siswa..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        required
                        value={matSummary}
                        onChange={(e) => setMatSummary(e.target.value)}
                        placeholder="Rangkuman materi"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={matRef}
                          onChange={(e) => setMatRef(e.target.value)}
                          placeholder="Referensi sumber (kosongkan jika perlu verifikasi)"
                          className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                        <div className="flex gap-2">
                          <select
                            value={matAttachType}
                            onChange={(e) => setMatAttachType(e.target.value)}
                            className="px-2 py-2 text-xs border border-slate-300 rounded-lg"
                          >
                            <option value="PDF">PDF</option>
                            <option value="PPTX">PPT/PPTX</option>
                            <option value="DOCX">DOC/DOCX</option>
                            <option value="IMG">Gambar</option>
                          </select>
                          <input
                            type="text"
                            value={matAttachName}
                            onChange={(e) => setMatAttachName(e.target.value)}
                            placeholder="Nama berkas (opsional)"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                          Terbitkan Materi
                        </button>
                        <button type="button" onClick={() => setShowAddMaterial(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-lg cursor-pointer">
                          Batal
                        </button>
                      </div>
                    </form>
                  )}

                  {activeModule.materials.map((mat: LearningMaterial) => {
                    const conceptMap = (() => {
                      try {
                        return JSON.parse(mat.concept_map_json || '[]') as Array<{ node: string; detail: string }>;
                      } catch {
                        return [];
                      }
                    })();
                    const submaterials = (() => {
                      try {
                        return JSON.parse(mat.submaterials_json || '[]') as Array<{ subtitle: string; body: string }>;
                      } catch {
                        return [];
                      }
                    })();
                    const glossary = (() => {
                      try {
                        return JSON.parse(mat.glossary_json || '[]') as Array<{ term: string; definition: string }>;
                      } catch {
                        return [];
                      }
                    })();
                    const tableData = (() => {
                      try {
                        return mat.supporting_table_json
                          ? (JSON.parse(mat.supporting_table_json) as { headers: string[]; rows: string[][] })
                          : null;
                      } catch {
                        return null;
                      }
                    })();

                    return (
                      <article key={mat.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-sm leading-relaxed">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <p className="text-xs font-mono text-slate-500">
                              Status CMS: {mat.cms_status} · Verifikasi: {mat.verification_status}
                              {mat.attachment_name ? ` · Lampiran ${mat.attachment_type}: ${mat.attachment_name}` : ''}
                            </p>
                            <h4 className="text-lg font-bold text-slate-900 mt-1">{mat.title}</h4>
                          </div>
                          {canEdit && (
                            <select
                              value={mat.cms_status}
                              onChange={(e) => handleMaterialStatus(mat.id, e.target.value)}
                              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="Draft">Draft</option>
                              <option value="Menunggu Review">Menunggu Review</option>
                              <option value="Disetujui">Disetujui</option>
                              <option value="Dipublikasikan">Dipublikasikan</option>
                              <option value="Diarsipkan">Diarsipkan</option>
                            </select>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h5 className="font-bold text-slate-900">1. Pengantar Bab &amp; 2. Tujuan Pembelajaran</h5>
                          <p className="text-slate-700">{mat.intro}</p>
                          <p className="text-blue-900 bg-blue-50/60 border border-blue-100 rounded-lg p-3 text-xs font-medium">
                            Tujuan Pembelajaran: {mat.objectives}
                          </p>
                        </div>

                        {conceptMap.length > 0 && (
                          <div>
                            <h5 className="font-bold text-slate-900 mb-3">3. Peta Konsep &amp; Diagram Alur Belajar</h5>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              {conceptMap.map((node, i) => (
                                <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                                  <p className="text-xs font-bold text-blue-700">0{i + 1}. {node.node}</p>
                                  <p className="text-xs text-slate-600 mt-1">{node.detail}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-3">
                          <h5 className="font-bold text-slate-900">4. Materi Inti &amp; 5. Penjelasan Submateri</h5>
                          <p className="text-slate-700">{mat.core_content}</p>
                          {submaterials.map((sub, i) => (
                            <div key={i} className="p-4 border border-slate-200 rounded-lg bg-slate-50/40">
                              <p className="font-semibold text-slate-900">{sub.subtitle}</p>
                              <p className="text-slate-700 mt-1">{sub.body}</p>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="p-4 border border-slate-200 rounded-lg">
                            <h5 className="font-bold text-slate-900 mb-1">6. Contoh dalam Kehidupan Sehari-hari</h5>
                            <p className="text-slate-700 text-xs leading-relaxed">{mat.daily_examples}</p>
                          </div>
                          <div className="p-4 border border-slate-200 rounded-lg">
                            <h5 className="font-bold text-slate-900 mb-1">9. Contoh Penerapan Terstruktur</h5>
                            <p className="text-slate-700 text-xs leading-relaxed">{mat.application_examples}</p>
                          </div>
                        </div>

                        {tableData && (
                          <div>
                            <h5 className="font-bold text-slate-900 mb-2">7–8. Ilustrasi Alur &amp; Tabel Pendukung</h5>
                            <div className="overflow-x-auto border border-slate-200 rounded-lg">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                                    {tableData.headers.map((h, i) => (
                                      <th key={i} className="py-2 px-3">{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {tableData.rows.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                      {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="py-2 px-3 text-slate-700">{cell}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}

                        <div className="p-4 border border-amber-200 bg-amber-50/40 rounded-lg">
                          <h5 className="font-bold text-slate-900 mb-1">10. Studi Kasus Kontekstual</h5>
                          <p className="text-slate-700 text-xs leading-relaxed">{mat.case_study}</p>
                        </div>

                        <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg">
                          <h5 className="font-bold text-slate-900 mb-1">11. Rangkuman Materi</h5>
                          <p className="text-slate-700 text-xs leading-relaxed">{mat.summary}</p>
                        </div>

                        {glossary.length > 0 && (
                          <div>
                            <h5 className="font-bold text-slate-900 mb-2">12. Glosarium Istilah Penting</h5>
                            <dl className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                              {glossary.map((g, i) => (
                                <div key={i} className="p-3 border border-slate-200 rounded-lg">
                                  <dt className="font-bold text-slate-900">{g.term}</dt>
                                  <dd className="text-slate-600 mt-1">{g.definition}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
                          <div>
                            <h5 className="font-bold text-slate-900 mb-1">13. Refleksi Pembelajaran</h5>
                            <p className="text-slate-700 whitespace-pre-line">{mat.reflection_prompts}</p>
                          </div>
                          <div>
                            <h5 className="font-bold text-slate-900 mb-1">14. Referensi Sumber Resmi</h5>
                            <p className="text-slate-600 whitespace-pre-line">{mat.references_text}</p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Video Pembelajaran Section */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Video className="w-4 h-4 text-blue-700" />
                      <span>Video Pembelajaran Unit</span>
                    </h3>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setShowAddVideo(!showAddVideo)}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        + Unggah / Tautkan Video Guru
                      </button>
                    )}
                  </div>

                  {showAddVideo && (
                    <form onSubmit={(e) => handleAddVideo(e, activeModule.id)} className="p-4 border border-blue-200 rounded-lg space-y-3 bg-blue-50/30">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          value={vidTitle}
                          onChange={(e) => setVidTitle(e.target.value)}
                          placeholder="Judul Video Pembelajaran"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <select
                          value={vidType}
                          onChange={(e) => setVidType(e.target.value)}
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Penjelasan Konsep">Penjelasan Konsep</option>
                          <option value="Demonstrasi">Demonstrasi</option>
                          <option value="Eksperimen">Eksperimen</option>
                          <option value="Pendukung">Pendukung</option>
                        </select>
                        <input
                          type="url"
                          value={vidUrl}
                          onChange={(e) => setVidUrl(e.target.value)}
                          placeholder="https://... (tautan video resmi)"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                      <button type="submit" className="px-4 py-1.5 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                        Simpan Video
                      </button>
                    </form>
                  )}

                  <div className="space-y-3">
                    {activeModule.videos.map((v) => (
                      <div key={v.id} className="p-4 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            {v.video_type} · {v.source_provider} · {v.duration_minutes} menit
                          </p>
                          <p className="text-sm font-semibold text-slate-900 mt-0.5">{v.title}</p>
                          <p className="text-xs text-slate-600 mt-1">{v.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {v.video_url ? (
                            <a
                              href={v.video_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => handleMarkProgress(course.id, activeModule.id, 'video_watched')}
                              className="px-3.5 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg"
                            >
                              Tonton Video
                            </a>
                          ) : (
                            <span className="text-xs font-medium text-amber-700">Slot Tersedia untuk Unggahan Guru</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Asisten Belajar AI (Gemini) di Ruang Belajar */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Bot className="w-4 h-4 text-blue-700" />
                      <span>Asisten Belajar AI — Berbasis Materi Terverifikasi Guru</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Tanyakan penjelasan ulang, rangkuman, latihan tambahan, atau materi pengayaan untuk bab ini.
                    </p>
                  </div>

                  <form onSubmit={(e) => handleAskAi(e, course.id, activeModule.id)} className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['penjelasan', 'Penjelasan Ulang'],
                          ['rangkuman', 'Buat Rangkuman'],
                          ['latihan', 'Latihan Tambahan'],
                          ['pembahasan', 'Pembahasan Soal'],
                          ['remedial', 'Bantuan Remedial'],
                          ['pengayaan', 'Materi Pengayaan'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setAiMode(k)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            aiMode === k
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={aiQuestion}
                        onChange={(e) => setAiQuestion(e.target.value)}
                        placeholder={`Tanyakan tentang "${activeModule.title}"...`}
                        className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={aiLoading}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{aiLoading ? 'Memproses...' : 'Tanya AI'}</span>
                      </button>
                    </div>
                  </form>

                  {aiError && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{aiError}</div>}

                  {aiReply && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                      {aiReply}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Belum ada bab pembelajaran pada semester ini.
              </div>
            )}
          </div>
        </div>

        {/* Modals */}
        {activeWorksheetId && (
          <WorksheetModal
            worksheetId={activeWorksheetId}
            user={user}
            onClose={() => setActiveWorksheetId(null)}
            onUpdated={() => loadCourseDetail(course.id)}
          />
        )}
        {activeProjectId && (
          <ProjectModal
            projectId={activeProjectId}
            user={user}
            onClose={() => setActiveProjectId(null)}
            onUpdated={() => loadCourseDetail(course.id)}
          />
        )}
        {activeQuizId && (
          <QuizModal
            quizId={activeQuizId}
            user={user}
            onClose={() => setActiveQuizId(null)}
            onUpdated={() => loadCourseDetail(course.id)}
          />
        )}
      </div>
    );
  }

  // COURSE CATALOG LIST
  const filteredCourses = courses.filter(
    (c) =>
      !search ||
      c.subject_name.toLowerCase().includes(search.toLowerCase()) ||
      c.subject_code.toLowerCase().includes(search.toLowerCase()) ||
      c.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ruang Mata Pelajaran SMP</h1>
          <p className="text-sm text-slate-600 mt-1">
            {user.role_code === 'SISWA'
              ? `Menampilkan mata pelajaran resmi Kelas ${user.grade_level === 7 ? 'VII' : user.grade_level === 8 ? 'VIII' : 'IX'} (${user.class_name}) dan Pendidikan Agama ${user.religion}.`
              : 'Seluruh ruang mata pelajaran Kelas VII (Seni Budaya), Kelas VIII & IX (Prakarya), serta pemisahan 5 kelas Pendidikan Agama.'}
          </p>
        </div>

        {user.role_code !== 'SISWA' && user.role_code !== 'ORTU' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['ALL', 7, 8, 9] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setGradeTab(g)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  gradeTab === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {g === 'ALL' ? 'Semua Jenjang' : `Kelas ${g === 7 ? 'VII' : g === 8 ? 'VIII' : 'IX'}`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari mata pelajaran (misal: IPA, Matematika, Bahasa Jawa)..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Tidak ada mata pelajaran yang cocok dengan filter pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-blue-400 transition-colors"
            >
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {c.short_name} · Kelas {c.grade_level === 7 ? 'VII' : c.grade_level === 8 ? 'VIII' : 'IX'} · {c.category}
                </p>
                <h2 className="text-base font-bold text-slate-900 mt-1.5">{c.subject_name}</h2>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">{c.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 truncate">{c.teacher_name}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCourseId(c.id)}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Masuk ({c.module_count} Bab)</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
