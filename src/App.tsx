import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Compass,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Server,
  X,
} from 'lucide-react';
import { api, registerUnauthorizedHandler, setAuthToken } from './api';
import { AuthStatus, AuthUser } from './types';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { CoursesView } from './components/CoursesView';
import { CurriculumCenterView } from './components/CurriculumCenterView';
import { QuestionBankView } from './components/QuestionBankView';
import { GradesAnalyticsView } from './components/GradesAnalyticsView';
import { MoodleIntegrationView } from './components/MoodleIntegrationView';
import { AiStudioView } from './components/AiStudioView';
import { AdminSystemView } from './components/AdminSystemView';

export default function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: number; title: string; message: string; category: string; is_read: number; created_at: string }>
  >([]);

  const fetchAuthStatus = () => {
    api
      .get<AuthStatus>('/api/auth/status')
      .then(setAuthStatus)
      .catch(() => null);
  };

  useEffect(() => {
    fetchAuthStatus();
    registerUnauthorizedHandler((msg) => {
      setAuthToken(null);
      setUser(null);
      setActiveTab('dashboard');
      setSelectedCourseId(null);
      setNotifOpen(false);
      setSessionNotice(msg);
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (user) {
      api
        .get<{ notifications: typeof notifications }>('/api/notifications')
        .then((res) => setNotifications(res.notifications))
        .catch(() => null);
    }
  }, [user]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setSessionNotice(null);
    setActiveTab('dashboard');
    setSelectedCourseId(null);
    setNotifOpen(false);
  };

  const handleNavigate = (tab: string, courseId?: number) => {
    setActiveTab(tab);
    if (courseId) {
      setSelectedCourseId(courseId);
    }
    setMobileMenuOpen(false);
  };

  const handleMarkNotifRead = async (id: number) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {
      // handled cleanly
    }
  };

  if (!user) {
    return (
      <LoginView
        authStatus={authStatus}
        sessionNotice={sessionNotice}
        onLoginSuccess={(u) => {
          setSessionNotice(null);
          setUser(u);
          setActiveTab('dashboard');
        }}
        onRefreshStatus={fetchAuthStatus}
      />
    );
  }

  const navItems: Array<{ id: string; label: string; icon: React.ReactNode; roles: AuthUser['role_code'][] }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'] },
    { id: 'courses', label: 'Mata Pelajaran', icon: <BookOpen className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'] },
    { id: 'curriculum', label: 'Pusat Kurikulum', icon: <Compass className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'] },
    { id: 'question-bank', label: 'Bank Soal', icon: <FileSpreadsheet className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU'] },
    { id: 'grades', label: 'Nilai & Analisis', icon: <BarChart3 className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'] },
    { id: 'ai-studio', label: 'Asisten AI Guru', icon: <Bot className="w-4 h-4" />, roles: ['ADMIN', 'GURU'] },
    { id: 'moodle', label: 'Integrasi Moodle', icon: <Server className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU'] },
    { id: 'admin', label: 'Administrasi & Panduan', icon: <Database className="w-4 h-4" />, roles: ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'] },
  ];

  const allowedNav = navItems.filter((item) => item.roles.includes(user.role_code));
  const unreadCount = notifications.filter((n) => n.is_read === 0).length;
  const activeNavLabel = allowedNav.find((n) => n.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            SMP Digital LMS
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {allowedNav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === item.id
                  ? 'bg-blue-50 text-blue-800 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {user.avatar_initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">
                {user.role_code} {user.class_name ? `· ${user.class_name}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Sesi</span>
          </button>
          <p className="text-[11px] text-slate-500 leading-snug pt-1 border-t border-slate-100">
            UPT SMPN 2 Gandusari · Pengembang: Fatma Syifa Izzul Fahma, S.Si., Gr.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 bg-white h-full flex flex-col justify-between p-4 z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <span className="font-display font-bold text-base text-slate-900">SMP Digital LMS</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg text-slate-500">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {allowedNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      activeTab === item.id ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 px-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar Sesi</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span className="hidden sm:inline">UPT SMPN 2 Gandusari / </span>
              <span className="font-semibold text-slate-900">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 relative cursor-pointer"
              aria-label="Notifikasi"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="ml-1 text-xs font-mono font-bold text-blue-700 tabular-nums">{unreadCount}</span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">Notifikasi ({notifications.length})</span>
                  <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer">
                    Tutup
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">Belum ada notifikasi.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          n.is_read ? 'bg-white border-slate-100 text-slate-500' : 'bg-blue-50/50 border-blue-100 text-slate-800'
                        }`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5">{n.message}</p>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkNotifRead(n.id)}
                            className="text-blue-700 font-semibold mt-1 hover:underline cursor-pointer"
                          >
                            Tandai dibaca
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardView user={user} onNavigate={handleNavigate} />}
          {activeTab === 'courses' && (
            <CoursesView
              user={user}
              initialCourseId={selectedCourseId}
              onClearInitialCourse={() => setSelectedCourseId(null)}
            />
          )}
          {activeTab === 'curriculum' && <CurriculumCenterView user={user} />}
          {activeTab === 'question-bank' && <QuestionBankView user={user} />}
          {activeTab === 'grades' && <GradesAnalyticsView user={user} />}
          {activeTab === 'ai-studio' && <AiStudioView user={user} />}
          {activeTab === 'moodle' && <MoodleIntegrationView user={user} />}
          {activeTab === 'admin' && <AdminSystemView user={user} onRefreshStatus={fetchAuthStatus} />}
        </main>
      </div>
    </div>
  );
}
