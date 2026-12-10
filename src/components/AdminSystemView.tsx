import React, { useEffect, useState } from 'react';
import {
  BookText,
  Database,
  Download,
  Globe,
  KeyRound,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { api, downloadBinaryFile, downloadTextFile } from '../api';
import { AuthUser } from '../types';

interface AdminSystemViewProps {
  user: AuthUser;
  onRefreshStatus?: () => void;
}

export const AdminSystemView: React.FC<AdminSystemViewProps> = ({ user, onRefreshStatus }) => {
  const [tab, setTab] = useState<'users' | 'academic' | 'backup' | 'account' | 'docs'>(
    user.role_code === 'ADMIN' ? 'users' : 'docs'
  );
  const [users, setUsers] = useState<
    Array<{
      id: number;
      name: string;
      email: string;
      role_code: string;
      class_name?: string;
      religion?: string;
      specialty?: string;
      child_name?: string;
      is_demo: number;
      is_active: number;
    }>
  >([]);
  const [meta, setMeta] = useState<{
    academicYears: Array<{ id: number; name: string; is_active: number }>;
    classes: Array<{ id: number; name: string; grade_level: number; homeroom_name: string; student_count: number }>;
    subjects: Array<{ id: number; code: string; name: string; category: string; grade_restriction: string }>;
    studentsList?: Array<{ id: number; name: string; email: string; nisn: string; class_name: string }>;
  } | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: number; user_email: string; action: string; detail: string; created_at: string }>>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Portal mode (Demo vs Sekolah Aktif)
  const [showDemoAccounts, setShowDemoAccounts] = useState<boolean>(true);
  const [zipDownloading, setZipDownloading] = useState(false);
  const [rosterSummary, setRosterSummary] = useState<{ available: boolean; count: number } | null>(null);
  const [universalStudentPassword, setUniversalStudentPassword] = useState('Smpn2Gandusari2026!');
  const [rosterZipDownloading, setRosterZipDownloading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);

  // New user form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('SISWA');
  const [newGrade, setNewGrade] = useState(7);
  const [newClassId, setNewClassId] = useState(1);
  const [newReligion, setNewReligion] = useState('Islam');
  const [newSpecialty, setNewSpecialty] = useState('Mata Pelajaran SMP');
  const [newStudentId, setNewStudentId] = useState<number>(1);

  // Bulk CSV import
  const [csvText, setCsvText] = useState(
    'name,email,password,role_code,class_name,religion,specialty,nisn_or_nip,child_email\nBudi Santoso,budi.7b@gmail.com,SandiSiswa2026!,SISWA,VII-B,Islam,,0091234501,\nSiti Rahayu,siti.guru@gmail.com,SandiGuru2026!,GURU,,,Matematika,198801012019032001,\nHendro Santoso,ortu.budi@gmail.com,SandiOrtu2026!,ORTU,,,,,budi.7b@gmail.com'
  );
  const [bulkResult, setBulkResult] = useState<{ created: number; skipped: number; errors: string[] } | null>(null);

  // Reset password inline
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');

  // Own change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [ownNewPassword, setOwnNewPassword] = useState('');

  // New class form
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState(7);

  const loadAdminData = () => {
    if (user.role_code === 'ADMIN' || user.role_code === 'KEPSEK') {
      api.get<{ users: typeof users }>('/api/admin/users').then((r) => setUsers(r.users)).catch(() => null);
      api.get<{ logs: typeof auditLogs }>('/api/audit-logs').then((r) => setAuditLogs(r.logs)).catch(() => null);
    }
    api
      .get<typeof meta>('/api/admin/meta')
      .then((res) => {
        setMeta(res);
        if (res?.studentsList?.[0]) {
          setNewStudentId(res.studentsList[0].id);
        }
      })
      .catch(() => null);
    api
      .get<{ showDemoAccounts?: boolean }>('/api/auth/status')
      .then((st) => {
        if (typeof st.showDemoAccounts === 'boolean') {
          setShowDemoAccounts(st.showDemoAccounts);
        }
      })
      .catch(() => null);
    if (user.role_code === 'ADMIN') {
      api
        .get<{ available: boolean; count: number }>('/api/admin/students-roster-summary')
        .then((r) => setRosterSummary(r))
        .catch(() => null);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user.role_code]);

  const handleTogglePortalMode = async (nextShowDemo: boolean) => {
    setMessage(null);
    setErrorMsg(null);
    try {
      await api.patch('/api/admin/portal-mode', { showDemoAccounts: nextShowDemo });
      setShowDemoAccounts(nextShowDemo);
      setMessage(
        nextShowDemo
          ? 'Mode Demonstrasi diaktifkan: tombol login cepat akun uji coba tampil di halaman depan.'
          : 'Mode Sekolah Aktif (Produksi) diaktifkan: kartu akun demo disembunyikan dari halaman login publik.'
      );
      onRefreshStatus?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengubah mode portal.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    try {
      await api.post('/api/admin/users', {
        name: newName,
        email: newEmail,
        password: newPassword,
        role_code: newRole,
        grade_level: newGrade,
        class_id: newClassId,
        religion: newReligion,
        specialty: newSpecialty,
        student_id: newStudentId,
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setMessage('Akun pengguna baru berhasil dibuat dan otomatis terhubung ke kelas/mapel terkait.');
      loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat akun pengguna.');
    }
  };

  const handleBulkCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    setBulkResult(null);
    setBulkProgress(null);
    try {
      const allLines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      const hasHeader = allLines[0]?.toLowerCase().startsWith('name,') || allLines[0]?.toLowerCase().startsWith('name;');
      const dataLines = hasHeader ? allLines.slice(1) : allLines;
      const chunkSize = 120;

      if (dataLines.length <= chunkSize) {
        const res = await api.post<{ created: number; skipped: number; errors: string[] }>('/api/admin/users/bulk-csv', {
          csvText,
        });
        setBulkResult(res);
        setMessage(`Impor CSV selesai: ${res.created} akun dibuat, ${res.skipped} email sudah terdaftar dilewati.`);
      } else {
        const totalChunks = Math.ceil(dataLines.length / chunkSize);
        let totalCreated = 0;
        let totalSkipped = 0;
        const allErrors: string[] = [];

        for (let i = 0; i < totalChunks; i++) {
          setBulkProgress(`Mengimpor kelompok ${i + 1} dari ${totalChunks} (${Math.min((i + 1) * chunkSize, dataLines.length)}/${dataLines.length} baris)...`);
          const slice = dataLines.slice(i * chunkSize, (i + 1) * chunkSize);
          const payloadText = hasHeader ? [allLines[0], ...slice].join('\n') : slice.join('\n');
          const res = await api.post<{ created: number; skipped: number; errors: string[] }>('/api/admin/users/bulk-csv', {
            csvText: payloadText,
          });
          totalCreated += res.created;
          totalSkipped += res.skipped;
          allErrors.push(...res.errors);
        }

        setBulkResult({ created: totalCreated, skipped: totalSkipped, errors: allErrors });
        setMessage(`Impor massal selesai: ${totalCreated} akun dibuat, ${totalSkipped} email sudah terdaftar dilewati.`);
      }
      loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengimpor CSV.');
    } finally {
      setBulkProgress(null);
    }
  };

  const handleRosterZipDownload = async () => {
    setMessage(null);
    setErrorMsg(null);
    if (universalStudentPassword.trim().length < 8) {
      setErrorMsg('Password universal siswa minimal 8 karakter.');
      return;
    }
    setRosterZipDownloading(true);
    try {
      const encodedPwd = encodeURIComponent(universalStudentPassword.trim());
      await downloadBinaryFile(
        `/api/admin/export-students-accounts-zip?password=${encodedPwd}`,
        'akun_923_siswa_upt_smpn2_gandusari.zip'
      );
      setMessage(
        `Paket 923 akun siswa (Password Universal: ${universalStudentPassword.trim()}) berhasil diunduh! Ekstrak ZIP lalu unggah 6 file CSV batch ke menu Impor Massal di website Railway Anda.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh paket akun siswa.');
    } finally {
      setRosterZipDownloading(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const template =
      'name,email,password,role_code,class_name,religion,specialty,nisn_or_nip,child_email\n' +
      'Siswa Contoh VII-B,siswa.7b@gmail.com,Sandi2026!,SISWA,VII-B,Islam,,0091234501,\n' +
      'Guru Mapel Contoh,guru.mtk@gmail.com,Sandi2026!,GURU,,,Matematika,198801012019032001,\n' +
      'Orang Tua Contoh,ortu.7b@gmail.com,Sandi2026!,ORTU,,,,,siswa.7b@gmail.com\n';
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_pengguna_upt_smpn2_gandusari.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleToggleUserStatus = async (targetId: number, currentActive: number) => {
    setMessage(null);
    setErrorMsg(null);
    try {
      await api.patch(`/api/admin/users/${targetId}/status`, { is_active: !currentActive });
      setMessage(`Status pengguna #${targetId} berhasil diperbarui.`);
      loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengubah status akun.');
    }
  };

  const handleResetUserPassword = async (targetId: number) => {
    setMessage(null);
    setErrorMsg(null);
    try {
      await api.patch(`/api/admin/users/${targetId}/reset-password`, { newPassword: resetPasswordInput });
      setResetUserId(null);
      setResetPasswordInput('');
      setMessage(`Kata sandi pengguna #${targetId} berhasil diatur ulang.`);
      loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengatur ulang kata sandi.');
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    try {
      const res = await api.post<{ message: string }>('/api/auth/change-password', {
        currentPassword,
        newPassword: ownNewPassword,
      });
      setCurrentPassword('');
      setOwnNewPassword('');
      setMessage(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengganti kata sandi.');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    try {
      const res = await api.post<{ createdCourses?: number }>('/api/admin/classes', {
        name: className,
        grade_level: classGrade,
        academic_year_id: meta?.academicYears[0]?.id || 1,
      });
      setClassName('');
      setMessage(
        `Rombongan belajar baru berhasil ditambahkan beserta ${res.createdCourses || 0} ruang mata pelajaran & modul otomatis.`
      );
      loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menambahkan rombel.');
    }
  };

  const handleBackupDownload = async () => {
    const snapshot = await api.get<Record<string, unknown>>('/api/admin/backup');
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_upt_smpn2_gandusari_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Cadangan data JSON berhasil diunduh.');
  };

  const handleProjectZipDownload = async () => {
    setMessage(null);
    setErrorMsg(null);
    setZipDownloading(true);
    try {
      await downloadBinaryFile('/api/admin/export-project-zip', 'lms-upt-smpn2-gandusari.zip');
      setMessage(
        'Paket kode sumber (.zip) berisi Dockerfile, railway.toml, package.json, src/, server/, dan sampul berhasil diunduh. Ekstrak lalu unggah isinya ke GitHub branch main.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh paket kode proyek.');
    } finally {
      setZipDownloading(false);
    }
  };

  const handleSubjectAdminsCsvDownload = async () => {
    setMessage(null);
    setErrorMsg(null);
    try {
      await downloadTextFile('/api/admin/export-subject-admins-csv', 'daftar_16_admin_mapel_upt_smpn2_gandusari.csv');
      setMessage('Daftar 16 akun Admin Mata Pelajaran (akses Kelas VII, VIII & IX) berhasil diunduh.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunduh daftar 16 admin mapel.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Administrasi Sekolah, Hosting &amp; Dokumentasi</h1>
          <p className="text-sm text-slate-600 mt-1">
            UPT SMPN 2 Gandusari — Pengelolaan akun seluruh elemen sekolah, rombel VII–IX, mode produksi, dan panduan hosting.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start flex-wrap">
          {user.role_code === 'ADMIN' && (
            <>
              <button
                type="button"
                onClick={() => setTab('users')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Pengguna &amp; Impor CSV
              </button>
              <button
                type="button"
                onClick={() => setTab('academic')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === 'academic' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Kelas &amp; Mapel
              </button>
              <button
                type="button"
                onClick={() => setTab('backup')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  tab === 'backup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Backup &amp; Audit
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'account' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Keamanan Akun
          </button>
          <button
            type="button"
            onClick={() => setTab('docs')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === 'docs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Panduan Hosting &amp; Go-Live
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {tab === 'users' && user.role_code === 'ADMIN' && (
        <div className="space-y-6">
          {/* Portal Mode Toggle */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-700" />
                <span>Status Portal Login Publik ({showDemoAccounts ? 'Mode Demonstrasi' : 'Mode Sekolah Aktif'})</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Saat website siap dibagikan ke seluruh siswa, guru, dan orang tua UPT SMPN 2 Gandusari, aktifkan Mode Sekolah Aktif
                agar kartu login akun uji coba tidak tampil di halaman depan.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleTogglePortalMode(true)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  showDemoAccounts
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Mode Demonstrasi
              </button>
              <button
                type="button"
                onClick={() => handleTogglePortalMode(false)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                  !showDemoAccounts
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Mode Sekolah Aktif
              </button>
            </div>
          </div>

          {rosterSummary?.available && (
            <div className="p-5 rounded-xl bg-blue-50 border border-blue-200 space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Download className="w-4 h-4 text-blue-700" />
                  <span>Paket Akun Siap Pakai: {rosterSummary.count} Siswa UPT SMPN 2 Gandusari (VII–IX)</span>
                </h2>
                <p className="text-xs text-slate-700 mt-1">
                  Berisi nama lengkap, email login singkat (contoh <code className="font-mono">adira.7a@smpn2.id</code>), password universal, daftar Excel untuk dibagikan ke wali kelas/siswa, serta 6 file CSV batch siap impor ke website Railway.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1 max-w-xs">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Password Universal Siswa (min. 8 karakter)
                  </label>
                  <input
                    type="text"
                    value={universalStudentPassword}
                    onChange={(e) => setUniversalStudentPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-blue-300 rounded-lg bg-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={rosterZipDownloading}
                  onClick={handleRosterZipDownload}
                  className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{rosterZipDownloading ? 'Menyiapkan ZIP Siswa...' : `Unduh Paket Akun ${rosterSummary.count} Siswa (.zip)`}</span>
                </button>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" />
                <span>16 Admin / Koordinator Mata Pelajaran (Akses Kelas VII, VIII &amp; IX)</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Setiap mata pelajaran memiliki akun khusus (<code className="font-mono">admin.bindo@smpn2.id</code>, <code className="font-mono">admin.mtk@smpn2.id</code>, <code className="font-mono">admin.ipa@smpn2.id</code>, dst.) dengan akses penuh ke seluruh rombel Kelas VII, VIII, dan IX sesuai mapelnya. Password awal: <code className="font-mono font-semibold">MapelSmpn2#2026</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSubjectAdminsCsvDownload}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Daftar 16 Admin Mapel (.csv)</span>
            </button>
          </div>

          <form onSubmit={handleCreateUser} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-700" />
              <span>Buat Akun Pengguna Baru (Satuan)</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama Lengkap"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email / ID Login (misal: nama@gmail.com)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Kata Sandi Awal (min. 6 karakter)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="SISWA">Siswa</option>
                <option value="GURU">Guru</option>
                <option value="KEPSEK">Kepala Sekolah</option>
                <option value="ORTU">Orang Tua/Wali</option>
                <option value="ADMIN">Administrator</option>
              </select>
              {newRole === 'SISWA' && (
                <>
                  <select
                    value={newClassId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setNewClassId(id);
                      const cls = meta?.classes.find((c) => c.id === id);
                      if (cls) setNewGrade(cls.grade_level);
                    }}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {meta?.classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name} (Jenjang {c.grade_level})
                      </option>
                    ))}
                  </select>
                  <select
                    value={newReligion}
                    onChange={(e) => setNewReligion(e.target.value)}
                    className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Islam">Islam</option>
                    <option value="Kristen Protestan">Kristen Protestan</option>
                    <option value="Katolik">Katolik</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Buddha">Buddha</option>
                  </select>
                </>
              )}
              {newRole === 'GURU' && (
                <input
                  type="text"
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  placeholder="Mata Pelajaran Diampu (misal: IPA / Matematika)"
                  className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              )}
              {newRole === 'ORTU' && (
                <select
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(Number(e.target.value))}
                  className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(meta?.studentsList || []).map((st) => (
                    <option key={st.id} value={st.id}>
                      Putra/Putri: {st.name} · Kelas {st.class_name} ({st.nisn})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button type="submit" className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer">
              Simpan Akun Pengguna
            </button>
          </form>

          {/* Bulk CSV Import */}
          <form onSubmit={handleBulkCsvImport} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-blue-700" />
                  <span>Impor Massal CSV Seluruh Elemen Sekolah</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Daftarkan ratusan Siswa, Guru, dan Orang Tua sekaligus dari file Excel/CSV. Rombel baru otomatis dibuatkan ruang mapelnya.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Template CSV</span>
                </button>
                <label className="px-3 py-1.5 border border-blue-200 bg-blue-50 text-blue-800 rounded-lg text-xs font-semibold hover:bg-blue-100 cursor-pointer">
                  <span>Pilih Berkas CSV</span>
                  <input type="file" accept=".csv,.txt" onChange={handleCsvFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg bg-slate-50"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={Boolean(bulkProgress)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {bulkProgress || 'Jalankan Impor CSV'}
              </button>
              {bulkResult && (
                <p className="text-xs text-slate-700 font-mono tabular-nums">
                  Berhasil: {bulkResult.created} · Dilewati: {bulkResult.skipped} · Galat: {bulkResult.errors.length}
                </p>
              )}
            </div>
            {bulkResult && bulkResult.errors.length > 0 && (
              <ul className="text-xs text-red-700 list-disc list-inside space-y-0.5">
                {bulkResult.errors.slice(0, 5).map((er, i) => (
                  <li key={i}>{er}</li>
                ))}
              </ul>
            )}
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-700" />
              <h3 className="text-sm font-bold text-slate-900">Daftar Pengguna Terdaftar ({users.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4">Nama</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Peran</th>
                    <th className="py-2.5 px-4">Keterangan Kelas / Bidang / Anak</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Kelola</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{u.name}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{u.email}</td>
                      <td className="py-2.5 px-4 font-semibold text-blue-700">{u.role_code}</td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {u.class_name
                          ? `Kelas ${u.class_name} · ${u.religion}`
                          : u.child_name
                          ? `Wali dari: ${u.child_name}`
                          : u.specialty || '-'}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={u.is_active ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                          {u.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <span className="text-slate-400"> · {u.is_demo ? 'Demo' : 'Sekolah'}</span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                            className="text-slate-700 hover:underline font-medium cursor-pointer"
                          >
                            {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetUserId(resetUserId === u.id ? null : u.id);
                              setResetPasswordInput('');
                            }}
                            className="text-blue-700 hover:underline font-medium cursor-pointer"
                          >
                            Reset Sandi
                          </button>
                        </div>
                        {resetUserId === u.id && (
                          <div className="mt-2 flex items-center justify-end gap-1.5">
                            <input
                              type="password"
                              minLength={8}
                              value={resetPasswordInput}
                              onChange={(e) => setResetPasswordInput(e.target.value)}
                              placeholder="Sandi baru min 8 kar"
                              className="px-2 py-1 border border-slate-300 rounded text-xs w-36"
                            />
                            <button
                              type="button"
                              onClick={() => handleResetUserPassword(u.id)}
                              className="px-2.5 py-1 bg-blue-700 text-white rounded text-xs font-semibold cursor-pointer"
                            >
                              Simpan
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'academic' && meta && user.role_code === 'ADMIN' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Rombongan Belajar (Kelas VII, VIII, IX)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menambah rombel baru otomatis memetakan seluruh mata pelajaran, bab, modul 14-bagian, dan LKPD jenjang terkait.
              </p>
            </div>
            <form onSubmit={handleCreateClass} className="flex gap-2">
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Nama Rombel (misal: VII-B)"
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <select
                value={classGrade}
                onChange={(e) => setClassGrade(Number(e.target.value))}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              >
                <option value={7}>Kelas VII</option>
                <option value={8}>Kelas VIII</option>
                <option value={9}>Kelas IX</option>
              </select>
              <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                Tambah Rombel
              </button>
            </form>
            <div className="divide-y divide-slate-100">
              {meta.classes.map((c) => (
                <div key={c.id} className="py-2.5 flex justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    {c.name} (Kelas {c.grade_level === 7 ? 'VII' : c.grade_level === 8 ? 'VIII' : 'IX'})
                  </span>
                  <span className="text-slate-600 tabular-nums">{c.student_count} Siswa · Wali: {c.homeroom_name || '-'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900">16 Kategori Mata Pelajaran Terdaftar</h2>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {meta.subjects.map((s) => (
                <div key={s.id} className="py-2 flex justify-between text-xs">
                  <span className="font-medium text-slate-900">{s.name}</span>
                  <span className="font-mono text-slate-500">
                    {s.code} · Kelas {s.grade_restriction}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'backup' && user.role_code === 'ADMIN' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-700" />
                <span>Backup &amp; Pemulihan Data Akademik</span>
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Unduh seluruh struktur mata pelajaran, dokumen kurikulum, CP, ATP, modul, dan kebijakan penilaian dalam format JSON terstruktur.
              </p>
            </div>
            <button
              type="button"
              onClick={handleBackupDownload}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Snapshot Backup JSON</span>
            </button>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-700" />
                <span>Paket Kode Sumber Proyek (.zip) untuk GitHub &amp; Railway</span>
              </h2>
              <p className="text-xs text-slate-700 mt-1">
                Berisi seluruh kode aplikasi bersih (<code className="font-mono">package.json</code>, <code className="font-mono">Dockerfile</code>, <code className="font-mono">railway.toml</code>, <code className="font-mono">src/</code>, <code className="font-mono">server/</code>, <code className="font-mono">public/</code>) tanpa data uji lokal. Ekstrak lalu unggah isinya ke branch <code className="font-mono">main</code> GitHub.
              </p>
            </div>
            <button
              type="button"
              disabled={zipDownloading}
              onClick={handleProjectZipDownload}
              className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{zipDownloading ? 'Menyiapkan ZIP...' : 'Unduh Kode Proyek (.zip)'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              <span>Log Audit Keamanan &amp; Aktivitas Sistem</span>
            </h3>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <div>
                    <span className="font-mono font-semibold text-blue-700">{l.action}</span> ·{' '}
                    <span className="text-slate-800">{l.detail}</span>
                  </div>
                  <span className="font-mono text-slate-500 tabular-nums shrink-0">
                    {l.user_email} · {l.created_at}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'account' && (
        <div className="max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-700" />
            <span>Ubah Kata Sandi Akun ({user.email})</span>
          </h2>
          <form onSubmit={handleChangeOwnPassword} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi Saat Ini</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi Baru (minimal 8 karakter)</label>
              <input
                type="password"
                required
                minLength={8}
                value={ownNewPassword}
                onChange={(e) => setOwnNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer">
              Simpan Kata Sandi Baru
            </button>
          </form>
        </div>
      )}

      {tab === 'docs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-700" />
              <span>1. Langsung Online Tanpa Moodle &amp; Tanpa .sch.id</span>
            </h2>
            <ol className="text-slate-600 text-xs leading-relaxed list-decimal list-inside space-y-1.5">
              <li>Aplikasi ini berjalan <strong>100% mandiri</strong> dengan database sendiri—tidak wajib memiliki server Moodle atau domain <code className="font-mono">.sch.id</code>.</li>
              <li>Untuk langsung online: klik <strong>Share / Deploy App</strong> di pojok kanan atas Google AI Studio guna mendapatkan link HTTPS publik siap bagikan ke grup WhatsApp guru/siswa.</li>
              <li>Login sebagai Administrator, ganti sandi di <strong>Keamanan Akun</strong>, ubah ke <strong>Mode Sekolah Aktif</strong>, lalu impor CSV akun guru, siswa, dan orang tua memakai email biasa (misal Gmail).</li>
            </ol>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BookText className="w-4 h-4 text-blue-700" />
              <span>2. Hosting Cloud Mandiri (Railway / Render / VPS / Domain Bebas)</span>
            </h2>
            <p className="text-slate-600 text-xs leading-relaxed">
              Jika ingin hosting mandiri di Railway, Fly.io, Render, atau VPS memakai <code className="font-mono">Dockerfile</code> (bisa pakai subdomain gratis bawaan penyedia cloud atau domain murah seperti <code className="font-mono">.my.id</code> / <code className="font-mono">.com</code>):
            </p>
            {user.role_code === 'ADMIN' && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-700">
                  Butuh paket kode bersih untuk diunggah ke GitHub branch <code className="font-mono">main</code>?
                </span>
                <button
                  type="button"
                  disabled={zipDownloading}
                  onClick={handleProjectZipDownload}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{zipDownloading ? 'Menyiapkan ZIP...' : 'Unduh Kode Proyek (.zip)'}</span>
                </button>
              </div>
            )}
            <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`docker build -t lms-smpn2-gandusari .
docker run -d --name lms-sekolah --restart unless-stopped \\
  -p 3000:3000 -v lms_data:/app/data \\
  -e SESSION_SECRET="$(openssl rand -hex 32)" \\
  -e GEMINI_API_KEY="KUNCI_GEMINI_ANDA" \\
  -e SHOW_DEMO_ACCOUNTS=false \\
  lms-smpn2-gandusari`}
            </pre>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Moodle Bersifat Opsional (Tidak Wajib)</h2>
            <p className="text-slate-600 text-xs leading-relaxed">
              Dikembangkan untuk <strong>UPT SMPN 2 Gandusari</strong> oleh <strong>Fatma Syifa Izzul Fahma, S.Si., Gr.</strong>.
              Tanpa Moodle pun seluruh modul belajar, LKPD visual + PDF, kuis otomatis, proyek, dan rekap nilai sudah berjalan penuh.
              Menu <strong>Integrasi Moodle</strong> hanya perlu diisi jika suatu saat sekolah mengaktifkan server Moodle terpisah.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Hak Akses Seluruh Elemen Sekolah</h2>
            <p className="text-slate-600 text-xs leading-relaxed">
              <strong>Kepala Sekolah:</strong> memantau grafik capaian &amp; audit akademik. <strong>Guru:</strong> mengelola materi 14-bagian,
              LKPD bervisualisasi, proyek, bank soal Moodle XML/GIFT, dan koreksi nilai. <strong>Siswa:</strong> belajar mandiri, LKPD &amp; PDF,
              kuis, dan asisten AI sesuai kelas &amp; agama. <strong>Orang Tua:</strong> memantau progres &amp; nilai putra/putri.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
