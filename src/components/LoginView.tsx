import React, { useEffect, useState } from 'react';
import { BookOpen, KeyRound, Lock, Mail, School, ShieldCheck, UserCheck } from 'lucide-react';
import { api, setAuthToken } from '../api';
import { AuthStatus, AuthUser } from '../types';

interface LoginViewProps {
  authStatus: AuthStatus | null;
  sessionNotice?: string | null;
  onLoginSuccess: (user: AuthUser) => void;
  onRefreshStatus: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ authStatus, sessionNotice, onLoginSuccess, onRefreshStatus }) => {
  const [email, setEmail] = useState('siswa7a@smpdigital.sch.id');
  const [password, setPassword] = useState('Demo2026!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(sessionNotice || null);
  const [coverFailed, setCoverFailed] = useState(false);

  const [showClaimAdmin, setShowClaimAdmin] = useState(false);
  const [newAdminPass, setNewAdminPass] = useState('');
  const [claimMessage, setClaimMessage] = useState<string | null>(null);

  useEffect(() => {
    if (sessionNotice) {
      setError(sessionNotice);
    }
  }, [sessionNotice]);

  useEffect(() => {
    if (authStatus && authStatus.showDemoAccounts === false && email === 'siswa7a@smpdigital.sch.id') {
      setEmail('');
      setPassword('');
    }
  }, [authStatus, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/api/auth/login', {
        email,
        password,
      });
      setAuthToken(res.token);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo2026!');
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/api/auth/login', {
        email: demoEmail,
        password: 'Demo2026!',
      });
      setAuthToken(res.token);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan akun demo.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setClaimMessage(null);
    try {
      const res = await api.post<{ message: string }>('/api/auth/claim-admin', {
        newPassword: newAdminPass,
      });
      setClaimMessage(res.message);
      setShowClaimAdmin(false);
      setEmail('admin@smpdigital.sch.id');
      setPassword(newAdminPass);
      onRefreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menetapkan kata sandi admin.');
    }
  };

  const roleLabels: Record<string, string> = {
    ADMIN: 'Administrator',
    KEPSEK: 'Kepala Sekolah',
    GURU: 'Guru',
    SISWA: 'Siswa',
    ORTU: 'Orang Tua/Wali',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Visual / Institutional Introduction */}
      <div className="lg:w-1/2 bg-slate-900 text-white flex flex-col justify-between p-8 lg:p-14 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2.5 text-blue-300 text-sm font-semibold mb-4">
            <School className="w-5 h-5 shrink-0" />
            <span>UPT SMPN 2 Gandusari · Kurikulum Nasional Fase D</span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-white max-w-xl leading-tight">
            SMP Digital Learning Management System
          </h1>
          <p className="mt-3 text-slate-300 text-sm lg:text-base max-w-xl leading-relaxed">
            Portal pembelajaran terpadu <strong className="text-white">UPT SMPN 2 Gandusari</strong> untuk Kelas VII, VIII, dan IX
            dengan arsitektur kompatibel Moodle Web Services REST API, 16 kategori mata pelajaran sesuai regulasi
            Kemendikdasmen terbaru, LKPD digital bervisualisasi interaktif, serta bank soal Moodle XML/GIFT.
          </p>
        </div>

        <div className="relative z-10 my-6 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-800">
          {!coverFailed ? (
            <img
              src="/assets/aistudio/Blue_and_White_Minimalist_Web_Developer_Presentation_1633ed51.png"
              alt="Sampul Learning Management System UPT SMP Negeri 2 Gandusari oleh Fatma Syifa Izzul Fahma, S.Si., Gr."
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className="w-full aspect-video object-cover object-center bg-slate-900"
            />
          ) : (
            <div className="w-full aspect-video bg-slate-800 flex flex-col items-center justify-center p-6 text-center">
              <BookOpen className="w-10 h-10 text-blue-400 mb-2" />
              <p className="text-lg font-bold text-white">UPT SMPN 2 Gandusari</p>
              <p className="text-xs text-slate-300 mt-1">Learning Management System · Fatma Syifa Izzul Fahma, S.Si., Gr.</p>
            </div>
          )}
          <div className="p-4 bg-slate-900/95 border-t border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              Status Sistem:{' '}
              {authStatus?.mode === 'MOODLE_LIVE'
                ? 'Terhubung Moodle Live'
                : authStatus?.showDemoAccounts === false
                ? 'LMS Mandiri Sekolah (Database Lokal)'
                : 'Mode Demonstrasi (Database Lokal Mandiri)'}
            </span>
            <span className="font-mono">SK BSKAP 046/2025 · SK BKPDM 020/2026</span>
          </div>
        </div>

        <div className="relative z-10 space-y-5 border-t border-slate-800 pt-5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-slate-400 text-xs">Identitas Sekolah</p>
              <p className="font-semibold text-white mt-0.5">UPT SMPN 2 Gandusari</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Pengembang Sistem</p>
              <p className="font-semibold text-white mt-0.5">Fatma Syifa Izzul Fahma, S.Si., Gr.</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-4">
            <div>
              <p className="text-slate-400 text-xs">Jenjang Fase D</p>
              <p className="font-semibold text-white mt-0.5 tabular-nums">Kelas VII – IX</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Kategori Mapel</p>
              <p className="font-semibold text-white mt-0.5 tabular-nums">16 Mata Pelajaran</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Standar Soal</p>
              <p className="font-semibold text-white mt-0.5">Moodle XML &amp; GIFT</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Login & Demo Access Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-lg space-y-6">
          <div>
            <p className="text-xs font-semibold text-blue-700">UPT SMPN 2 Gandusari</p>
            <h2 className="text-2xl font-bold text-slate-900 mt-0.5">Masuk ke Portal Akademik</h2>
            <p className="text-sm text-slate-600 mt-1">
              Silakan masuk menggunakan akun sekolah Anda atau pilih akun uji coba Mode Demonstrasi di bawah.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          {claimMessage && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {claimMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="login-email">
                Alamat Email Sekolah
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  placeholder="nama@smpdigital.sch.id"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="login-password">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  placeholder="Masukkan kata sandi"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Memverifikasi Sesi...' : 'Masuk ke LMS'}
            </button>

            {authStatus && !authStatus.adminClaimed && !authStatus.adminEnvConfigured && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>Mode produksi? Tetapkan kata sandi Administrator awal.</span>
                <button
                  type="button"
                  onClick={() => setShowClaimAdmin(!showClaimAdmin)}
                  className="text-blue-700 hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Klaim Admin
                </button>
              </div>
            )}
          </form>

          {showClaimAdmin && (
            <form onSubmit={handleClaimAdmin} className="bg-white border border-blue-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Pengaturan Kata Sandi Administrator Produksi</span>
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={newAdminPass}
                onChange={(e) => setNewAdminPass(e.target.value)}
                placeholder="Kata sandi baru minimal 8 karakter"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Simpan Kata Sandi Admin
                </button>
                <button
                  type="button"
                  onClick={() => setShowClaimAdmin(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {/* Demo Accounts Quick Switcher (hanya tampil bila Mode Demonstrasi aktif) */}
          {authStatus && authStatus.showDemoAccounts !== false && authStatus.demoAccounts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-700" />
                  <span>Akses Cepat Akun Demonstrasi (Data Sintetis)</span>
                </h3>
                <span className="text-xs text-slate-500 font-mono">Sandi: Demo2026!</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {authStatus.demoAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemo(acc.email)}
                    className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900 truncate">{acc.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {roleLabels[acc.role_code] || acc.role_code} · {acc.email}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <footer className="pt-2 text-center text-xs text-slate-500">
            <span>UPT SMPN 2 Gandusari</span>
            <span aria-hidden="true"> · </span>
            <span>Dikembangkan oleh Fatma Syifa Izzul Fahma, S.Si., Gr.</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
