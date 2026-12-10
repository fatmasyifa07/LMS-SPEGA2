import React, { useEffect, useState } from 'react';
import { RefreshCw, Server, Shield } from 'lucide-react';
import { api } from '../api';
import { AuthUser, MoodlePublicConfig } from '../types';

interface SyncLog {
  id: number;
  sync_type: string;
  status: string;
  records_processed: number;
  message: string;
  created_at: string;
}

export const MoodleIntegrationView: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [config, setConfig] = useState<MoodlePublicConfig | null>(null);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [baseUrl, setBaseUrl] = useState('');
  const [wsEndpoint, setWsEndpoint] = useState('/webservice/rest/server.php');
  const [serviceName, setServiceName] = useState('smp_lms_webservice');
  const [apiToken, setApiToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadConfig = () => {
    setLoading(true);
    api
      .get<{ config: MoodlePublicConfig; logs: SyncLog[] }>('/api/moodle/config')
      .then((res) => {
        setConfig(res.config);
        setLogs(res.logs);
        setBaseUrl(res.config.base_url || '');
        setWsEndpoint(res.config.ws_endpoint || '/webservice/rest/server.php');
        setServiceName(res.config.service_name || 'smp_lms_webservice');
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await api.put('/api/moodle/config', {
        base_url: baseUrl,
        ws_endpoint: wsEndpoint,
        service_name: serviceName,
        api_token: apiToken,
      });
      setApiToken('');
      setFeedback('Konfigurasi Moodle berhasil disimpan di backend (token tidak pernah dikirim ke browser).');
      loadConfig();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi Moodle.');
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.post<{ connected: boolean; status: string }>('/api/moodle/test');
      setFeedback(`Hasil Uji Koneksi: ${res.status}`);
      loadConfig();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal menguji koneksi Moodle.');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async (scope: 'courses' | 'users' | 'grades') => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.post<{ mode: string; message?: string; recordsProcessed?: number }>('/api/moodle/sync', { scope });
      setFeedback(res.message || `Sinkronisasi ${scope} selesai (${res.recordsProcessed || 0} rekaman).`);
      loadConfig();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Sinkronisasi gagal.');
    } finally {
      setBusy(false);
    }
  };

  if (loading || !config) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  const isAdmin = user.role_code === 'ADMIN';

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">Moodle Web Services REST API Layer</p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Integrasi Server Moodle LMS</h1>
          <p className="text-sm text-slate-600 mt-1">
            Mendukung koneksi langsung Moodle REST API (<code className="font-mono text-xs">core_webservice_get_site_info</code>,{' '}
            <code className="font-mono text-xs">core_course_get_courses</code>, <code className="font-mono text-xs">core_user_get_users</code>,{' '}
            <code className="font-mono text-xs">gradereport_user_get_grade_items</code>) atau Mode Demonstrasi lokal.
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-slate-500">Status Koneksi Saat Ini</p>
          <p className="text-sm font-bold text-slate-900 mt-0.5">{config.connection_status}</p>
          <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
            Sinkronisasi Terakhir: {config.last_sync_at || 'Belum pernah'}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-slate-900 text-white text-xs font-medium">{feedback}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-700" />
              <span>Moodle Integration Settings</span>
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Token Backend: {config.has_token ? 'Tersimpan Aman' : 'Kosong'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Moodle Base URL</label>
            <input
              type="url"
              disabled={!isAdmin}
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://lms.smpnusantara.sch.id"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Web Service Endpoint</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={wsEndpoint}
                onChange={(e) => setWsEndpoint(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Configuration Name</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>

          {isAdmin && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                API Token Baru (Opsional — hanya disimpan di server)
              </label>
              <input
                type="password"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Masukkan wstoken Moodle (tidak akan ditampilkan ulang)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start gap-2">
            <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              Keamanan Terjaga: Token Web Service Moodle hanya disimpan di server/environment variable dan tidak pernah
              dikirimkan ke kode frontend.
            </span>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Simpan Konfigurasi
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleTest}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Uji Koneksi Moodle
              </button>
            </div>
          )}
        </form>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Operasi Sinkronisasi Data Moodle</h2>
            <p className="text-xs text-slate-600 mt-1">
              Apabila server Moodle belum dikonfigurasi, sistem secara jujur menjalankan validasi antrean lokal pada Mode Demonstrasi.
            </p>
          </div>

          {isAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSync('courses')}
                className="p-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sinkron Kursus</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSync('users')}
                className="p-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sinkron Pengguna</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSync('grades')}
                className="p-3 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sinkron Nilai</span>
              </button>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Synchronization Logs</h3>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
              {logs.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">Belum ada log sinkronisasi.</p>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="p-3 text-xs">
                    <div className="flex justify-between font-mono text-slate-500">
                      <span>{l.sync_type} · {l.status}</span>
                      <span className="tabular-nums">{l.created_at}</span>
                    </div>
                    <p className="text-slate-800 mt-1">{l.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
