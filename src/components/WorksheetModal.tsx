import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Download, FileSpreadsheet, X } from 'lucide-react';
import { api } from '../api';
import { AuthUser, WorksheetSummary } from '../types';
import { LkpdVisualDiagram } from './LkpdVisualDiagram';

interface WorksheetSubmission {
  id: number;
  student_id: number;
  student_name?: string;
  nisn?: string;
  observation_data_json: string;
  analysis_answers_json: string;
  activity_result: string;
  conclusion: string;
  reflection: string;
  status: string;
  score: number | null;
  teacher_feedback: string | null;
  submitted_at: string;
}

interface WorksheetModalProps {
  worksheetId: number;
  user: AuthUser;
  onClose: () => void;
  onUpdated: () => void;
}

export const WorksheetModal: React.FC<WorksheetModalProps> = ({ worksheetId, user, onClose, onUpdated }) => {
  const [ws, setWs] = useState<(WorksheetSummary & { course_title: string; module_title: string }) | null>(null);
  const [submission, setSubmission] = useState<WorksheetSubmission | null>(null);
  const [allSubmissions, setAllSubmissions] = useState<WorksheetSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Student form states
  const [rows, setRows] = useState<Array<[string, string, string, string]>>([
    ['1', '', '', ''],
    ['2', '', '', ''],
    ['3', '', '', ''],
  ]);
  const [analysisAnswers, setAnalysisAnswers] = useState<string[]>(['', '']);
  const [activityResult, setActivityResult] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [reflection, setReflection] = useState('');

  // Teacher grading states
  const [gradeMap, setGradeMap] = useState<Record<number, { score: string; feedback: string }>>({});

  const loadData = () => {
    setLoading(true);
    api
      .get<{
        worksheet: WorksheetSummary & { course_title: string; module_title: string };
        submission: WorksheetSubmission | null;
        allSubmissions: WorksheetSubmission[];
      }>(`/api/worksheets/${worksheetId}`)
      .then((res) => {
        setWs(res.worksheet);
        setSubmission(res.submission);
        setAllSubmissions(res.allSubmissions || []);
        if (res.submission) {
          try {
            const parsedRows = JSON.parse(res.submission.observation_data_json) as Array<[string, string, string, string]>;
            if (Array.isArray(parsedRows) && parsedRows.length > 0) setRows(parsedRows);
            const parsedAns = JSON.parse(res.submission.analysis_answers_json) as string[];
            if (Array.isArray(parsedAns) && parsedAns.length > 0) setAnalysisAnswers(parsedAns);
          } catch {
            // keep default
          }
          setActivityResult(res.submission.activity_result || '');
          setConclusion(res.submission.conclusion || '');
          setReflection(res.submission.reflection || '');
        }
        const initialGrades: Record<number, { score: string; feedback: string }> = {};
        (res.allSubmissions || []).forEach((s) => {
          initialGrades[s.id] = {
            score: s.score !== null ? String(s.score) : '85',
            feedback: s.teacher_feedback || '',
          };
        });
        setGradeMap(initialGrades);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [worksheetId]);

  const handleSubmitStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await api.post(`/api/worksheets/${worksheetId}/submit`, {
        observation_data: rows,
        analysis_answers: analysisAnswers,
        activity_result: activityResult,
        conclusion,
        reflection,
      });
      setMessage('LKPD berhasil dikirim ke guru pengampu.');
      loadData();
      onUpdated();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal mengirim LKPD.');
    } finally {
      setSaving(false);
    }
  };

  const handleGrade = async (subId: number) => {
    const entry = gradeMap[subId];
    if (!entry) return;
    await api.post(`/api/worksheets/submissions/${subId}/grade`, {
      score: Number(entry.score),
      teacher_feedback: entry.feedback,
    });
    setMessage('Nilai LKPD berhasil disimpan dan diperbarui ke rekap nilai.');
    loadData();
    onUpdated();
  };

  const handleDownloadPdf = () => {
    if (!ws) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 40;
    const lineHeight = 16;
    const addWrapped = (label: string, text: string, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      const lines = doc.splitTextToSize(`${label}${text}`, 500) as string[];
      for (const line of lines) {
        if (y > 780) {
          doc.addPage();
          y = 44;
        }
        doc.text(line, 44, y);
        y += lineHeight;
      }
      y += 6;
    };

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('UPT SMPN 2 GANDUSARI — LEMBAR KERJA PESERTA DIDIK (LKPD)', 44, y);
    y += 18;
    doc.setFontSize(14);
    addWrapped('', ws.title, true);
    doc.setFontSize(10);
    addWrapped('Mata Pelajaran / Bab: ', `${ws.course_title} · ${ws.module_title}`);
    addWrapped('Identitas Siswa: ', `${user.name} (${user.class_name || 'SMP'})`);

    // Schematic visual diagram in PDF
    if (y > 680) {
      doc.addPage();
      y = 44;
    }
    doc.setDrawColor(192, 86, 150);
    doc.setFillColor(253, 244, 249);
    doc.roundedRect(44, y, 505, 70, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`Skema Visual Alur Kegiatan LKPD (${ws.subject_name || ws.subject_code || 'Umum'})`, 54, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    ['1. Amati Konsep & Variabel', '2. Catat Data Tabel', '3. Analisis & Simpulkan'].forEach((label, idx) => {
      const bx = 54 + idx * 165;
      doc.setDrawColor(140, 47, 104);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(bx, y + 26, 150, 32, 4, 4, 'FD');
      doc.text(label, bx + 10, y + 45);
      if (idx < 2) {
        doc.line(bx + 152, y + 42, bx + 163, y + 42);
      }
    });
    y += 84;

    doc.setFontSize(10);
    addWrapped('Tujuan Kegiatan: ', ws.objective);
    addWrapped('Kompetensi: ', ws.competencies);
    addWrapped('Dasar Teori: ', ws.theory_foundation);
    addWrapped('Alat dan Bahan: ', ws.tools_materials);
    addWrapped('Petunjuk Pengerjaan: ', ws.instructions);

    const steps = JSON.parse(ws.steps_json || '[]') as string[];
    addWrapped('Langkah Kegiatan: ', steps.map((s, i) => `${i + 1}. ${s}`).join('\n'));

    addWrapped('Data Tabel Pengamatan:', '', true);
    rows.forEach((r) => {
      addWrapped(`Baris ${r[0]}: `, `${r[1]} | ${r[2]} | ${r[3]}`);
    });

    const aQuestions = JSON.parse(ws.analysis_questions_json || '[]') as string[];
    aQuestions.forEach((q, idx) => {
      addWrapped(`Pertanyaan Analisis ${idx + 1}: `, q, true);
      addWrapped('Jawaban: ', analysisAnswers[idx] || '-');
    });

    addWrapped('Hasil Kegiatan: ', activityResult || '-');
    addWrapped('Kesimpulan: ', conclusion || '-');
    addWrapped('Refleksi: ', reflection || '-');

    doc.save(`LKPD_${worksheetId}_${ws.title.slice(0, 24).replace(/\s+/g, '_')}.pdf`);
  };

  if (loading || !ws) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 w-full max-w-2xl text-sm text-slate-600">Memuat LKPD digital...</div>
      </div>
    );
  }

  const steps = JSON.parse(ws.steps_json || '[]') as string[];
  const headers = JSON.parse(ws.observation_table_headers_json || '[]') as string[];
  const analysisQuestions = JSON.parse(ws.analysis_questions_json || '[]') as string[];
  const rubric = JSON.parse(ws.rubric_json || '[]') as Array<{ aspect: string; maxScore: number; criteria: string }>;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-700">{ws.course_title} · {ws.module_title}</p>
            <h2 className="text-lg font-bold text-slate-900 truncate">{ws.title}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {message && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {message}
            </div>
          )}

          {/* 1-7 Structured Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">Identitas Siswa</p>
              <p className="font-semibold text-slate-900 mt-0.5">{user.name} · {user.class_name || 'Guru/Admin'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Kompetensi Dikembangkan</p>
              <p className="text-slate-800 mt-0.5">{ws.competencies}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-semibold text-slate-500">Tujuan Kegiatan</p>
              <p className="text-slate-800 mt-0.5">{ws.objective}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-semibold text-slate-500">Dasar Teori</p>
              <p className="text-slate-700 mt-0.5 leading-relaxed">{ws.theory_foundation}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Alat &amp; Bahan</p>
              <p className="text-slate-700 mt-0.5">{ws.tools_materials}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Petunjuk Pengerjaan</p>
              <p className="text-slate-700 mt-0.5 whitespace-pre-line">{ws.instructions}</p>
            </div>
          </div>

          <LkpdVisualDiagram
            subjectCode={ws.subject_code}
            subjectName={ws.subject_name}
            title={ws.title}
            gradeLevel={ws.grade_level}
            chapterNumber={ws.chapter_number}
            onPopulateObservationRows={user.role_code === 'SISWA' ? (newRows) => setRows(newRows) : undefined}
          />

          <div>
            <h3 className="font-bold text-slate-900 mb-2">Langkah Kegiatan</h3>
            <ol className="list-decimal list-inside space-y-1 text-slate-700">
              {steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>

          {/* Student Submission Form */}
          {user.role_code === 'SISWA' && (
            <form onSubmit={handleSubmitStudent} className="space-y-5 border-t border-slate-200 pt-5">
              {submission && (
                <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Status: {submission.status}
                  </span>
                  {submission.score !== null && (
                    <span className="font-mono font-bold tabular-nums">
                      Nilai: {submission.score} · Umpan Balik: {submission.teacher_feedback || '-'}
                    </span>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-blue-700" />
                    <span>Tabel Pengamatan Digital</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRows([...rows, [String(rows.length + 1), '', '', '']])}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    + Tambah Baris
                  </button>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        {headers.map((h, i) => (
                          <th key={i} className="py-2 px-3">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((r, rIdx) => (
                        <tr key={rIdx}>
                          {[0, 1, 2, 3].map((cIdx) => (
                            <td key={cIdx} className="p-2">
                              <input
                                type="text"
                                value={r[cIdx]}
                                onChange={(e) => {
                                  const next = [...rows];
                                  next[rIdx] = [...next[rIdx]] as [string, string, string, string];
                                  next[rIdx][cIdx] = e.target.value;
                                  setRows(next);
                                }}
                                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                                placeholder={cIdx === 0 ? String(rIdx + 1) : 'Isi data...'}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-slate-900">Pertanyaan Analisis</h3>
                {analysisQuestions.map((q, idx) => (
                  <div key={idx}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {idx + 1}. {q}
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={analysisAnswers[idx] || ''}
                      onChange={(e) => {
                        const next = [...analysisAnswers];
                        next[idx] = e.target.value;
                        setAnalysisAnswers(next);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hasil Kegiatan</label>
                <textarea
                  rows={2}
                  required
                  value={activityResult}
                  onChange={(e) => setActivityResult(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  placeholder="Ringkas hasil kegiatan pengamatan/praktik..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kesimpulan ({ws.conclusion_prompt})
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={conclusion}
                    onChange={(e) => setConclusion(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Refleksi ({ws.reflection_prompt})
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {saving ? 'Menyimpan...' : submission ? 'Perbarui Kiriman LKPD' : 'Kirim LKPD ke Guru'}
              </button>
            </form>
          )}

          {/* Teacher / Admin / Kepsek Grading & Review Panel */}
          {(user.role_code === 'GURU' || user.role_code === 'ADMIN' || user.role_code === 'KEPSEK') && (
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Kiriman LKPD Siswa ({allSubmissions.length})</h3>
              {allSubmissions.length === 0 ? (
                <p className="text-slate-500 text-sm">Belum ada siswa yang mengumpulkan LKPD ini.</p>
              ) : (
                <div className="space-y-4">
                  {allSubmissions.map((s) => {
                    const parsedRows = (() => {
                      try {
                        const r = JSON.parse(s.observation_data_json || '[]');
                        return Array.isArray(r) ? (r as string[][]) : [];
                      } catch {
                        return [];
                      }
                    })();
                    const parsedAnswers = (() => {
                      try {
                        const a = JSON.parse(s.analysis_answers_json || '[]');
                        return Array.isArray(a) ? (a as string[]) : [];
                      } catch {
                        return [];
                      }
                    })();
                    return (
                      <div key={s.id} className="p-4 border border-slate-200 rounded-xl space-y-3 bg-slate-50/40">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                          <p className="font-semibold text-slate-900">
                            {s.student_name} <span className="text-xs font-mono text-slate-500">({s.nisn})</span>
                          </p>
                          <span className="text-xs font-medium text-slate-600">
                            Status: {s.status} · Dikumpulkan {s.submitted_at}
                            {s.score !== null ? ` · Nilai: ${s.score}` : ''}
                          </span>
                        </div>

                        {parsedRows.length > 0 && (
                          <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                  {headers.map((h, i) => (
                                    <th key={i} className="py-1.5 px-2.5">{h}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {parsedRows.map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    {headers.map((_, cIdx) => (
                                      <td key={cIdx} className="py-1.5 px-2.5 text-slate-700 align-top">
                                        {row[cIdx] || '-'}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {parsedAnswers.length > 0 && (
                          <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
                            <p className="font-bold text-slate-800">Jawaban Pertanyaan Analisis:</p>
                            {analysisQuestions.map((q, qIdx) => (
                              <div key={qIdx} className="text-slate-700">
                                <span className="font-semibold">{qIdx + 1}. {q}</span>
                                <p className="text-slate-600 pl-3 mt-0.5">{parsedAnswers[qIdx] || '-'}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                            <p className="font-semibold text-slate-500">Hasil Kegiatan</p>
                            <p className="text-slate-800 mt-0.5">{s.activity_result || '-'}</p>
                          </div>
                          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                            <p className="font-semibold text-slate-500">Kesimpulan</p>
                            <p className="text-slate-800 mt-0.5">{s.conclusion || '-'}</p>
                          </div>
                          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                            <p className="font-semibold text-slate-500">Refleksi</p>
                            <p className="text-slate-800 mt-0.5">{s.reflection || '-'}</p>
                          </div>
                        </div>

                        {(user.role_code === 'GURU' || user.role_code === 'ADMIN') && (
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end pt-1">
                            <div>
                              <label className="block text-xs text-slate-500 mb-1">Nilai (0–100)</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={gradeMap[s.id]?.score ?? '85'}
                                onChange={(e) =>
                                  setGradeMap({
                                    ...gradeMap,
                                    [s.id]: { ...gradeMap[s.id], score: e.target.value },
                                  })
                                }
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white font-mono tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-xs text-slate-500 mb-1">Umpan Balik Guru</label>
                              <input
                                type="text"
                                value={gradeMap[s.id]?.feedback ?? ''}
                                onChange={(e) =>
                                  setGradeMap({
                                    ...gradeMap,
                                    [s.id]: { ...gradeMap[s.id], feedback: e.target.value },
                                  })
                                }
                                placeholder="Catatan konstruktif untuk siswa..."
                                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleGrade(s.id)}
                              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Simpan Nilai
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Rubrik Penilaian */}
          <div className="border-t border-slate-200 pt-4">
            <h3 className="font-bold text-slate-900 mb-2">Rubrik Penilaian LKPD</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3">Aspek Penilaian</th>
                    <th className="py-2 px-3">Kriteria</th>
                    <th className="py-2 px-3 text-right">Skor Maks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rubric.map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 px-3 font-semibold text-slate-800">{r.aspect}</td>
                      <td className="py-2 px-3 text-slate-600">{r.criteria}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">{r.maxScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
