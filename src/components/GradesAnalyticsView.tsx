import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Settings2 } from 'lucide-react';
import { api } from '../api';
import { AuthUser } from '../types';

interface GradeRow {
  id: number;
  student_name?: string;
  nisn?: string;
  class_name?: string;
  subject_name: string;
  course_title: string;
  semester_code: string;
  formative_avg: number;
  lkpd_avg: number;
  project_avg: number;
  summative_avg: number;
  attitude_score: number;
  final_score: number;
  remedial_status: string;
  teacher_note: string | null;
}

interface GradingPolicy {
  school_name: string;
  kktp_threshold: number;
  weight_formative: number;
  weight_lkpd: number;
  weight_project: number;
  weight_summative: number;
  allow_parent_view: number;
}

export const GradesAnalyticsView: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [policy, setPolicy] = useState<GradingPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadGrades = () => {
    setLoading(true);
    api
      .get<{ policy: GradingPolicy; grades: GradeRow[] }>('/api/grades')
      .then((res) => {
        setPolicy(res.policy);
        setGrades(res.grades);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGrades();
  }, [user.id]);

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policy) return;
    await api.put('/api/grading-policy', policy);
    setMessage('Kebijakan bobot nilai dan ambang KKTP sekolah berhasil diperbarui.');
    setShowPolicyForm(false);
    loadGrades();
  };

  const handleDownloadCsv = () => {
    const header = ['Mata Pelajaran', 'Kelas', 'Siswa', 'Formatif', 'LKPD', 'Proyek', 'Sumatif', 'Sikap', 'Nilai Akhir', 'Status'];
    const lines = grades.map((g) =>
      [
        `"${g.subject_name}"`,
        `"${g.class_name || user.class_name || '-'}"`,
        `"${g.student_name || user.name}"`,
        g.formative_avg,
        g.lkpd_avg,
        g.project_avg,
        g.summative_avg,
        g.attitude_score,
        g.final_score,
        `"${g.remedial_status}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap_nilai_smp_${user.role_code.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const avgFinal =
    grades.length > 0 ? (grades.reduce((acc, g) => acc + Number(g.final_score || 0), 0) / grades.length).toFixed(1) : '0.0';
  const tuntasCount = grades.filter((g) => g.remedial_status === 'Tuntas').length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sistem Penilaian &amp; Analisis Hasil Belajar</h1>
          <p className="text-sm text-slate-600 mt-1">
            Rekapitulasi nilai formatif, LKPD, proyek, sumatif, status ketuntasan KKTP, serta pengaturan bobot fleksibel kebijakan sekolah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Laporan CSV</span>
          </button>
          {user.role_code === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setShowPolicyForm(!showPolicyForm)}
              className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-4 h-4" />
              <span>Atur Bobot &amp; KKTP</span>
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}

      {policy && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Rerata Nilai Akhir</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{avgFinal}</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">Dari {grades.length} rekaman penilaian</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Ketuntasan Belajar (KKTP {policy.kktp_threshold})</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
              {tuntasCount} / {grades.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">Ambang KKTP dapat disesuaikan sekolah</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Komposisi Bobot Sekolah</p>
            <p className="text-xs font-mono text-slate-900 mt-2 tabular-nums">
              Fmt {policy.weight_formative}% · LKPD {policy.weight_lkpd}% · Proyek {policy.weight_project}% · Sumatif {policy.weight_summative}%
            </p>
          </div>
        </div>
      )}

      {showPolicyForm && policy && user.role_code === 'ADMIN' && (
        <form onSubmit={handleSavePolicy} className="bg-white border border-blue-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Pengaturan Kebijakan Penilaian Sekolah</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs text-slate-600 mb-1">Ambang KKTP</label>
              <input
                type="number"
                value={policy.kktp_threshold}
                onChange={(e) => setPolicy({ ...policy, kktp_threshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Bobot Formatif (%)</label>
              <input
                type="number"
                value={policy.weight_formative}
                onChange={(e) => setPolicy({ ...policy, weight_formative: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Bobot LKPD (%)</label>
              <input
                type="number"
                value={policy.weight_lkpd}
                onChange={(e) => setPolicy({ ...policy, weight_lkpd: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Bobot Proyek (%)</label>
              <input
                type="number"
                value={policy.weight_project}
                onChange={(e) => setPolicy({ ...policy, weight_project: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Bobot Sumatif (%)</label>
              <input
                type="number"
                value={policy.weight_summative}
                onChange={(e) => setPolicy({ ...policy, weight_summative: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
              Simpan Kebijakan Penilaian
            </button>
            <button type="button" onClick={() => setShowPolicyForm(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-lg cursor-pointer">
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Visual Achievement Chart */}
      {!loading && grades.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-700" />
            <span>Grafik Pencapaian Kompetensi per Mata Pelajaran</span>
          </h2>
          <div className="space-y-3">
            {grades.slice(0, 10).map((g) => (
              <div key={g.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {g.subject_name} {g.student_name ? `· ${g.student_name} (${g.class_name})` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    {g.final_score} · {g.remedial_status}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${g.remedial_status === 'Tuntas' ? 'bg-emerald-600' : 'bg-amber-600'}`}
                    style={{ width: `${Math.min(100, Math.max(5, g.final_score))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grade Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                {grades[0]?.student_name && <th className="py-3 px-4">Siswa / Kelas</th>}
                <th className="py-3 px-4">Mata Pelajaran</th>
                <th className="py-3 px-4 text-right">Formatif</th>
                <th className="py-3 px-4 text-right">LKPD</th>
                <th className="py-3 px-4 text-right">Proyek</th>
                <th className="py-3 px-4 text-right">Sumatif</th>
                <th className="py-3 px-4 text-right">Nilai Akhir</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">Memuat data penilaian...</td>
                </tr>
              ) : grades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">Belum ada data nilai yang dipublikasikan.</td>
                </tr>
              ) : (
                grades.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/60">
                    {g.student_name && (
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-slate-900">{g.student_name}</p>
                        <p className="text-slate-500">{g.class_name}</p>
                      </td>
                    )}
                    <td className="py-3 px-4 font-medium text-slate-900">{g.subject_name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{g.formative_avg}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{g.lkpd_avg}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{g.project_avg}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{g.summative_avg}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">{g.final_score}</td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span className={g.remedial_status === 'Tuntas' ? 'text-emerald-700' : 'text-amber-700'}>
                        {g.remedial_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
