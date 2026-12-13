import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, CheckCircle2, ClipboardCheck, FileText, GraduationCap, Users } from 'lucide-react';
import { api } from '../api';
import { AuthUser } from '../types';

interface DashboardViewProps {
  user: AuthUser;
  onNavigate: (tab: string, courseId?: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ user, onNavigate }) => {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .get<Record<string, unknown>>('/api/dashboard')
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat dashboard.'))
      .finally(() => setLoading(false));
  }, [user.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-red-200 rounded-xl text-sm text-red-700">
        {error || 'Data dashboard tidak tersedia.'}
      </div>
    );
  }

  const announcements = (data.announcements || []) as Array<{
    id: number;
    title: string;
    content: string;
    created_at: string;
  }>;
  const moodleMode = String(data.moodleMode || 'DEMO_MODE');
  const moodleStatus = String(data.moodleStatus || 'Belum Terhubung (Mode Demonstrasi)');

  const roleSubtitle: Record<string, string> = {
    SISWA: `Kelas ${user.class_name || '-'} · Jenjang Kelas ${user.grade_level === 7 ? 'VII' : user.grade_level === 8 ? 'VIII' : 'IX'} · Agama ${user.religion || '-'}`,
    GURU: user.subject_name
      ? `Admin / Guru Mata Pelajaran · ${user.subject_name} (Kelas VII–IX)`
      : `Guru Pengampu · ${user.religion_scope ? `Khusus ${user.religion_scope}` : 'Mata Pelajaran Kurikulum Nasional'}`,
    KEPSEK: 'Monitoring Akademik & Ketercapaian Kurikulum Sekolah',
    ADMIN: 'Konsol Pengelolaan Akademik, Pengguna & Integrasi Moodle',
    ORTU: 'Pemantauan Progres Belajar & Rekap Nilai Putra/Putri',
  };

  return (
    <div className="space-y-6">
      {/* Identity & Context Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            UPT SMPN 2 Gandusari · Tahun Ajaran 2025/2026 · Semester Ganjil · {moodleMode === 'MOODLE_LIVE' ? 'Terhubung Moodle' : 'Mode Demonstrasi'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Selamat Datang, {user.name}</h1>
          <p className="text-sm text-slate-600 mt-1">{roleSubtitle[user.role_code]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Buka Mata Pelajaran</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('curriculum')}
            className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Pusat Kurikulum</span>
          </button>
        </div>
      </div>

      {/* SISWA DASHBOARD */}
      {user.role_code === 'SISWA' && (
        <>
          {(() => {
            const summary = data.summary as {
              enrolledCourses: number;
              avgProgress: number;
              pendingTasks: number;
              upcomingQuizzesCount: number;
            };
            const courses = (data.courses || []) as Array<{
              id: number;
              title: string;
              subject_name: string;
              subject_code: string;
              teacher_name: string;
              progress_pct: number;
              latest_grade: number;
            }>;
            const pendingLkpd = (data.pendingLkpd || []) as Array<{
              id: number;
              title: string;
              due_date: string;
              course_id: number;
              course_title: string;
            }>;
            const upcomingQuizzes = (data.upcomingQuizzes || []) as Array<{
              id: number;
              title: string;
              assessment_kind: string;
              time_limit_minutes: number;
              course_id: number;
              course_title: string;
            }>;

            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Mata Pelajaran Aktif</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.enrolledCourses}</p>
                    <p className="text-xs text-slate-500 mt-1">Sesuai Kelas &amp; Agama Terdaftar</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Rata-rata Progres Belajar</p>
                    <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{summary.avgProgress}%</p>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${summary.avgProgress}%` }} />
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">LKPD Perlu Dikerjakan</p>
                    <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{summary.pendingTasks}</p>
                    <p className="text-xs text-slate-500 mt-1">Lembar Kerja Peserta Didik</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Kuis &amp; Asesmen Tersedia</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.upcomingQuizzesCount}</p>
                    <p className="text-xs text-slate-500 mt-1">Formatif &amp; Sumatif Bab</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base font-bold text-slate-900">Progres Mata Pelajaran Saya</h2>
                      <button
                        type="button"
                        onClick={() => onNavigate('courses')}
                        className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Lihat Semua</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {courses.slice(0, 6).map((c) => (
                        <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('courses', c.id)}
                              className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {c.subject_name}
                            </button>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {c.subject_code} · Guru: {c.teacher_name}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <div className="w-28">
                              <div className="flex justify-between text-xs text-slate-600 mb-1 tabular-nums">
                                <span>Progres</span>
                                <span>{Math.round(c.progress_pct)}%</span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-600 rounded-full"
                                  style={{ width: `${Math.round(c.progress_pct)}%` }}
                                />
                              </div>
                            </div>
                            <span className="text-xs font-mono text-slate-700 w-16 text-right tabular-nums">
                              {c.latest_grade > 0 ? `Nilai ${c.latest_grade}` : 'Proses'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-xl p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-3">Tugas LKPD Mendatang</h2>
                      {pendingLkpd.length === 0 ? (
                        <p className="text-sm text-slate-500">Semua LKPD telah diselesaikan.</p>
                      ) : (
                        <div className="space-y-3">
                          {pendingLkpd.slice(0, 4).map((w) => (
                            <div key={w.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                              <button
                                type="button"
                                onClick={() => onNavigate('courses', w.course_id)}
                                className="text-sm font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                              >
                                {w.title}
                              </button>
                              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                {w.course_title} · Tenggat {w.due_date || 'Akhir Bab'}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-6">
                      <h2 className="text-base font-bold text-slate-900 mb-3">Jadwal Kuis &amp; Asesmen</h2>
                      <div className="space-y-3">
                        {upcomingQuizzes.slice(0, 4).map((q) => (
                          <div key={q.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('courses', q.course_id)}
                              className="text-sm font-medium text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {q.title}
                            </button>
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              {q.assessment_kind} · {q.time_limit_minutes} menit
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}

      {/* GURU DASHBOARD */}
      {user.role_code === 'GURU' && (
        <>
          {(() => {
            const summary = data.summary as {
              assignedCourses: number;
              pendingManualGrading: number;
              publishedMaterials: number;
            };
            const courses = (data.courses || []) as Array<{
              id: number;
              title: string;
              class_name: string;
              grade_level: number;
              student_count: number;
              module_count: number;
            }>;
            const ungradedAttempts = (data.ungradedAttempts || []) as Array<{
              id: number;
              quiz_title: string;
              student_name: string;
              course_id?: number;
              course_title: string;
            }>;
            const ungradedLkpd = (data.ungradedLkpd || []) as Array<{
              id: number;
              worksheet_title: string;
              student_name: string;
              course_id?: number;
              course_title: string;
            }>;

            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Kelas &amp; Mapel Diampu</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.assignedCourses}</p>
                    <p className="text-xs text-slate-500 mt-1">Terdistribusi Kelas VII–IX</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Menunggu Penilaian Guru</p>
                    <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{summary.pendingManualGrading}</p>
                    <p className="text-xs text-slate-500 mt-1">Uraian &amp; LKPD Siswa</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500">Materi Terpublikasi</p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{summary.publishedMaterials}</p>
                    <p className="text-xs text-slate-500 mt-1">Modul 14-Bagian Aktif</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-4">Daftar Kelas Diampu</h2>
                    <div className="divide-y divide-slate-100">
                      {courses.map((c) => (
                        <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <button
                              type="button"
                              onClick={() => onNavigate('courses', c.id)}
                              className="text-sm font-semibold text-slate-900 hover:text-blue-700 text-left cursor-pointer"
                            >
                              {c.title}
                            </button>
                            <p className="text-xs text-slate-500 tabular-nums">
                              Kelas {c.class_name} · {c.module_count} Bab · {c.student_count} Siswa Terdaftar
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('courses', c.id)}
                            className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                          >
                            Kelola
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-4">Antrean Koreksi Manual</h2>
                    {ungradedAttempts.length === 0 && ungradedLkpd.length === 0 ? (
                      <div className="py-6 text-center text-sm text-slate-500">
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                        Seluruh kiriman LKPD dan uraian kuis telah dinilai.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {ungradedAttempts.map((a) => (
                          <div key={`att-${a.id}`} className="p-3 border border-slate-200 rounded-lg flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-900">{a.quiz_title}</p>
                              <p className="text-xs text-slate-500">{a.student_name} · {a.course_title}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('courses', a.course_id ? Number(a.course_id) : undefined)}
                              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              Koreksi
                            </button>
                          </div>
                        ))}
                        {ungradedLkpd.map((l) => (
                          <div key={`lkpd-${l.id}`} className="p-3 border border-slate-200 rounded-lg flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-900">{l.worksheet_title}</p>
                              <p className="text-xs text-slate-500">{l.student_name} · {l.course_title}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('courses', l.course_id ? Number(l.course_id) : undefined)}
                              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              Nilai LKPD
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}

      {/* ORTU DASHBOARD */}
      {user.role_code === 'ORTU' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(() => {
            const child = data.child as { name: string; nisn: string; class_name: string; grade_level: number; religion: string } | undefined;
            const grades = (data.grades || []) as Array<{
              id: number;
              subject_name: string;
              final_score: number;
              remedial_status: string;
            }>;
            return (
              <>
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-blue-700" />
                    <span>Identitas Peserta Didik</span>
                  </h2>
                  {child ? (
                    <dl className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <dt className="text-xs text-slate-500">Nama Siswa</dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">{child.name}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">NISN</dt>
                        <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">{child.nisn}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Kelas</dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">{child.class_name}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Pendidikan Agama</dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">{child.religion}</dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-sm text-slate-500">Data siswa tertaut belum ditemukan.</p>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-slate-900">Rekap Nilai Dipublikasikan</h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('grades')}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Rincian Nilai
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {grades.map((g) => (
                      <div key={g.id} className="py-2.5 flex items-center justify-between text-sm">
                        <span className="text-slate-800 font-medium">{g.subject_name}</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {g.final_score} · {g.remedial_status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ADMIN & KEPSEK DASHBOARD */}
      {(user.role_code === 'ADMIN' || user.role_code === 'KEPSEK') && (
        <>
          {(() => {
            const summary = data.summary as {
              totalUsers: number;
              totalStudents: number;
              totalTeachers: number;
              totalClasses: number;
              totalSubjects: number;
              totalCourses: number;
              totalMaterials: number;
              totalQuestions: number;
            };
            const gradeDist = (data.gradeDistribution || []) as Array<{
              grade_level: number;
              course_count: number;
              avg_score: number;
            }>;
            const recentLogs = (data.recentLogs || []) as Array<{
              id: number;
              user_email: string;
              action: string;
              detail: string;
              created_at: string;
            }>;

            return (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> Total Pengguna
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.totalUsers}</p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {summary.totalTeachers} Guru · {summary.totalStudents} Siswa
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" /> Ruang Mata Pelajaran
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.totalCourses}</p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {summary.totalSubjects} Kategori · {summary.totalClasses} Rombel
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5" /> Materi &amp; Bank Soal
                    </p>
                    <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{summary.totalQuestions}</p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">{summary.totalMaterials} Modul 14-Bagian</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> Status Koneksi Moodle
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-2">{moodleStatus}</p>
                    {user.role_code === 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('moodle')}
                        className="text-xs text-blue-700 font-semibold hover:underline mt-1 cursor-pointer"
                      >
                        Atur Integrasi Moodle
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-4">Statistik Jenjang Kelas VII, VIII &amp; IX</h2>
                    <div className="space-y-4">
                      {gradeDist.map((g) => (
                        <div key={g.grade_level} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-slate-800">
                              Kelas {g.grade_level === 7 ? 'VII' : g.grade_level === 8 ? 'VIII' : 'IX'}
                            </span>
                            <span className="text-xs font-mono text-slate-600 tabular-nums">
                              {g.course_count} Mapel · Rerata Nilai {g.avg_score}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-700 rounded-full"
                              style={{ width: `${Math.min(100, Math.max(12, g.avg_score || 50))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="text-base font-bold text-slate-900 mb-4">Aktivitas Sistem Terbaru</h2>
                    <div className="divide-y divide-slate-100">
                      {recentLogs.map((log) => (
                        <div key={log.id} className="py-2.5">
                          <p className="text-sm text-slate-800">{log.detail}</p>
                          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                            {log.action} · {log.user_email} · {log.created_at}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}

      {/* Pengumuman Sekolah */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">Pengumuman Akademik</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.map((a) => (
            <div key={a.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50/60">
              <p className="text-sm font-semibold text-slate-900">{a.title}</p>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{a.content}</p>
              <p className="text-xs text-slate-400 mt-2 font-mono tabular-nums">{a.created_at}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
