import React, { useEffect, useState } from 'react';
import { Bot, CheckCircle2, FileEdit, XCircle } from 'lucide-react';
import { api } from '../api';
import { AuthUser, CourseItem } from '../types';

interface AiDraft {
  id: number;
  course_id: number | null;
  course_title: string | null;
  draft_type: string;
  title: string;
  content_json: string;
  review_status: 'Menunggu Review Guru' | 'Disetujui' | 'Ditolak' | 'Dipublikasikan';
  creator_name: string;
  created_at: string;
}

export const AiStudioView: React.FC<{ user: AuthUser }> = () => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [drafts, setDrafts] = useState<AiDraft[]>([]);
  const [courseId, setCourseId] = useState<number>(0);
  const [draftType, setDraftType] = useState<'Materi' | 'LKPD' | 'Soal' | 'Rubrik' | 'Riset'>('LKPD');
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDraft, setSelectedDraft] = useState<AiDraft | null>(null);

  const loadAll = () => {
    api
      .get<{ courses: CourseItem[] }>('/api/courses')
      .then((res) => {
        setCourses(res.courses);
        if (res.courses[0] && !courseId) setCourseId(res.courses[0].id);
      })
      .catch(() => null);
    api
      .get<{ drafts: AiDraft[] }>('/api/ai/drafts')
      .then((res) => {
        setDrafts(res.drafts);
        if (res.drafts[0] && !selectedDraft) setSelectedDraft(res.drafts[0]);
      })
      .catch(() => null);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId || !topic.trim()) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await api.post<{ id: number }>('/api/ai/teacher-draft', {
        course_id: courseId,
        draft_type: draftType,
        topic,
      });
      setTopic('');
      loadAll();
      const updated = await api.get<{ drafts: AiDraft[] }>('/api/ai/drafts');
      const created = updated.drafts.find((d) => d.id === res.id);
      if (created) setSelectedDraft(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghasilkan draf AI.');
    } finally {
      setGenerating(false);
    }
  };

  const handleReview = async (id: number, review_status: 'Disetujui' | 'Ditolak' | 'Dipublikasikan') => {
    await api.patch(`/api/ai/drafts/${id}`, { review_status });
    loadAll();
  };

  const parsedDraft = (() => {
    if (!selectedDraft) return null;
    try {
      return JSON.parse(selectedDraft.content_json) as {
        title?: string;
        summary?: string;
        objectives?: string[];
        sections?: Array<{ heading: string; content: string }>;
        questions_or_criteria?: Array<{ label: string; detail: string; answer_or_max_score: string }>;
        verification_note?: string;
      };
    } catch {
      return null;
    }
  })();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <p className="text-xs font-medium text-blue-700">Asisten Penyusunan Perangkat Ajar &amp; Riset Kurikulum</p>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">AI Authoring &amp; Research Assistant untuk Guru</h1>
        <p className="text-sm text-slate-600 mt-1">
          Membantu guru menyusun draf Materi, LKPD, Soal HOTS, Rubrik Penilaian, dan Pemetaan Referensi Kurikulum.
          Seluruh keluaran AI berstatus <strong>Menunggu Review Guru</strong> sebelum dapat dipublikasikan ke siswa.
        </p>
      </div>

      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

      <form onSubmit={handleGenerate} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Bot className="w-4 h-4 text-blue-700" />
          <span>Buat Draf Baru Berbasis Kurikulum Nasional</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran &amp; Kelas</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Perangkat</label>
            <select
              value={draftType}
              onChange={(e) => setDraftType(e.target.value as typeof draftType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="Materi">Draf Modul Materi</option>
              <option value="LKPD">Draf LKPD Digital</option>
              <option value="Soal">Draf Soal Latihan HOTS</option>
              <option value="Rubrik">Draf Rubrik Penilaian</option>
              <option value="Riset">Riset &amp; Kesesuaian CP</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Topik / Submateri Pembelajaran</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Pengukuran Massa Jenis dengan Gelas Ukur"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={generating}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {generating ? 'Menyusun...' : 'Buat Draf AI'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 max-h-[65vh] overflow-y-auto">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">Daftar Draf ({drafts.length})</h3>
          {drafts.length === 0 ? (
            <p className="text-xs text-slate-500 px-2 py-4">Belum ada draf AI yang dibuat.</p>
          ) : (
            drafts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDraft(d)}
                className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  selectedDraft?.id === d.id
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-white border-transparent hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-mono text-slate-500">
                  {d.draft_type} · {d.review_status}
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2">{d.title}</p>
                <p className="text-xs text-slate-500 mt-1">{d.course_title || '-'}</p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          {selectedDraft && parsedDraft ? (
            <div className="space-y-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedDraft.draft_type} · Status: {selectedDraft.review_status} · Oleh {selectedDraft.creator_name}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">{parsedDraft.title || selectedDraft.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleReview(selectedDraft.id, 'Disetujui')}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Setujui</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(selectedDraft.id, 'Dipublikasikan')}
                    className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Publikasikan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(selectedDraft.id, 'Ditolak')}
                    className="px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tolak</span>
                  </button>
                </div>
              </div>

              {parsedDraft.summary && <p className="text-slate-700 leading-relaxed">{parsedDraft.summary}</p>}

              {parsedDraft.objectives && parsedDraft.objectives.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1">Tujuan Pembelajaran</h4>
                  <ul className="list-disc list-inside text-slate-700 space-y-1">
                    {parsedDraft.objectives.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedDraft.sections &&
                parsedDraft.sections.map((sec, i) => (
                  <div key={i} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <h4 className="font-bold text-slate-900">{sec.heading}</h4>
                    <p className="text-slate-700 mt-1 whitespace-pre-line">{sec.content}</p>
                  </div>
                ))}

              {parsedDraft.questions_or_criteria && parsedDraft.questions_or_criteria.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900">Butir Soal / Kriteria Penilaian</h4>
                  {parsedDraft.questions_or_criteria.map((item, i) => (
                    <div key={i} className="p-3 border border-slate-200 rounded-lg text-xs">
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="text-slate-700 mt-1">{item.detail}</p>
                      <p className="text-blue-800 font-mono mt-1">Kunci/Skor: {item.answer_or_max_score}</p>
                    </div>
                  ))}
                </div>
              )}

              {parsedDraft.verification_note && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Catatan Verifikasi: {parsedDraft.verification_note}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-12">Pilih draf di sebelah kiri atau buat draf AI baru di atas.</p>
          )}
        </div>
      </div>
    </div>
  );
};
