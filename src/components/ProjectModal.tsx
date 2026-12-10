import React, { useEffect, useState } from 'react';
import { CheckCircle2, Layers, X } from 'lucide-react';
import { api } from '../api';
import { AuthUser, ProjectSummary } from '../types';

interface ProjectSubmission {
  id: number;
  student_name?: string;
  nisn?: string;
  product_title: string;
  product_summary: string;
  documentation_notes: string;
  presentation_link: string | null;
  reflection: string;
  status: string;
  score: number | null;
  teacher_feedback: string | null;
  submitted_at: string;
}

interface ProjectModalProps {
  projectId: number;
  user: AuthUser;
  onClose: () => void;
  onUpdated: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ projectId, user, onClose, onUpdated }) => {
  const [proj, setProj] = useState<(ProjectSummary & { course_title: string; module_title: string }) | null>(null);
  const [submission, setSubmission] = useState<ProjectSubmission | null>(null);
  const [allSubmissions, setAllSubmissions] = useState<ProjectSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const [productTitle, setProductTitle] = useState('');
  const [productSummary, setProductSummary] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [presLink, setPresLink] = useState('');
  const [reflection, setReflection] = useState('');
  const [gradeMap, setGradeMap] = useState<Record<number, { score: string; feedback: string }>>({});

  const loadData = () => {
    setLoading(true);
    api
      .get<{
        project: ProjectSummary & { course_title: string; module_title: string };
        submission: ProjectSubmission | null;
        allSubmissions: ProjectSubmission[];
      }>(`/api/projects/${projectId}`)
      .then((res) => {
        setProj(res.project);
        setSubmission(res.submission);
        setAllSubmissions(res.allSubmissions || []);
        if (res.submission) {
          setProductTitle(res.submission.product_title);
          setProductSummary(res.submission.product_summary);
          setDocNotes(res.submission.documentation_notes);
          setPresLink(res.submission.presentation_link || '');
          setReflection(res.submission.reflection);
        }
        const gm: Record<number, { score: string; feedback: string }> = {};
        (res.allSubmissions || []).forEach((s) => {
          gm[s.id] = { score: s.score !== null ? String(s.score) : '88', feedback: s.teacher_feedback || '' };
        });
        setGradeMap(gm);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/api/projects/${projectId}/submit`, {
      product_title: productTitle,
      product_summary: productSummary,
      documentation_notes: docNotes,
      presentation_link: presLink,
      reflection,
    });
    setMessage('Karya proyek berhasil dikumpulkan untuk dinilai guru.');
    loadData();
    onUpdated();
  };

  const handleGrade = async (subId: number) => {
    const g = gradeMap[subId];
    if (!g) return;
    await api.post(`/api/projects/submissions/${subId}/grade`, {
      score: Number(g.score),
      teacher_feedback: g.feedback,
    });
    setMessage('Nilai proyek berhasil disimpan.');
    loadData();
    onUpdated();
  };

  if (loading || !proj) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 w-full max-w-2xl text-sm text-slate-600">Memuat panduan proyek...</div>
      </div>
    );
  }

  const steps = JSON.parse(proj.steps_json || '[]') as string[];
  const rubric = JSON.parse(proj.rubric_json || '[]') as Array<{ aspect: string; maxScore: number }>;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-700">
              {proj.pedagogical_approach} · {proj.course_title}
            </p>
            <h2 className="text-lg font-bold text-slate-900 truncate">{proj.title}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {message && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">Latar Belakang</p>
              <p className="text-slate-700 mt-1 leading-relaxed">{proj.background}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Rumusan Masalah</p>
              <p className="text-slate-700 mt-1 leading-relaxed">{proj.problem_statement}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Tujuan &amp; Hasil yang Diharapkan</p>
              <p className="text-slate-700 mt-1">{proj.objectives} — {proj.expected_output}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Panduan Dokumentasi &amp; Presentasi</p>
              <p className="text-slate-700 mt-1">{proj.documentation_guide} {proj.presentation_guide}</p>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-700" />
              <span>Tahapan Pengerjaan Proyek</span>
            </h3>
            <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
              {steps.map((st, idx) => (
                <li key={idx}>{st}</li>
              ))}
            </ul>
          </div>

          {user.role_code === 'SISWA' && (
            <form onSubmit={handleSubmit} className="border-t border-slate-200 pt-5 space-y-4">
              {submission && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Status: {submission.status}
                  </span>
                  {submission.score !== null && (
                    <span className="font-mono font-bold">Nilai: {submission.score} · {submission.teacher_feedback}</span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Produk / Hasil Karya</label>
                  <input
                    type="text"
                    required
                    value={productTitle}
                    onChange={(e) => setProductTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    placeholder="Contoh: Poster Edukasi Pengukuran Lab"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tautan Presentasi / Berkas (Opsional)</label>
                  <input
                    type="text"
                    value={presLink}
                    onChange={(e) => setPresLink(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ringkasan Produk &amp; Cara Kerja</label>
                <textarea
                  rows={3}
                  required
                  value={productSummary}
                  onChange={(e) => setProductSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Dokumentasi Proses Pengerjaan</label>
                  <textarea
                    rows={2}
                    required
                    value={docNotes}
                    onChange={(e) => setDocNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Refleksi ({proj.reflection_prompt})</label>
                  <textarea
                    rows={2}
                    required
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <button type="submit" className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg cursor-pointer">
                {submission ? 'Perbarui Pengumpulan Proyek' : 'Kumpulkan Hasil Proyek'}
              </button>
            </form>
          )}

          {(user.role_code === 'GURU' || user.role_code === 'ADMIN') && (
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Pengumpulan Proyek Siswa ({allSubmissions.length})</h3>
              {allSubmissions.map((s) => (
                <div key={s.id} className="p-4 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-900">{s.student_name} ({s.nisn}) — {s.product_title}</span>
                    <span className="text-slate-500">{s.status}</span>
                  </div>
                  <p className="text-xs text-slate-700">{s.product_summary}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Nilai (0–100)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gradeMap[s.id]?.score ?? '88'}
                        onChange={(e) => setGradeMap({ ...gradeMap, [s.id]: { ...gradeMap[s.id], score: e.target.value } })}
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-500 mb-1">Umpan Balik</label>
                      <input
                        type="text"
                        value={gradeMap[s.id]?.feedback ?? ''}
                        onChange={(e) => setGradeMap({ ...gradeMap, [s.id]: { ...gradeMap[s.id], feedback: e.target.value } })}
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleGrade(s.id)}
                      className="px-4 py-2 bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Simpan Nilai
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-slate-200 pt-4">
            <h3 className="font-bold text-slate-900 mb-2">Rubrik Penilaian Proyek</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {rubric.map((r, i) => (
                <div key={i} className="p-3 border border-slate-200 rounded-lg bg-slate-50">
                  <p className="text-xs font-semibold text-slate-800">{r.aspect}</p>
                  <p className="text-sm font-mono font-bold text-blue-700 mt-1 tabular-nums">Maks {r.maxScore}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
