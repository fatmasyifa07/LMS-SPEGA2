import React, { useEffect, useState } from 'react';
import { BookCheck, CheckCircle2, ExternalLink, FileSearch, Plus } from 'lucide-react';
import { api } from '../api';
import { AuthUser } from '../types';

interface CurriculumDoc {
  id: number;
  title: string;
  document_number: string;
  issuer: string;
  publish_year: number;
  category: string;
  summary: string;
  source_url: string;
  verification_status: string;
  last_updated: string;
}

interface OutcomeItem {
  id: number;
  subject_name: string;
  subject_code: string;
  phase: string;
  element_name: string;
  cp_text: string;
  document_number: string;
  grade_restriction: string;
}

interface ObjectiveItem {
  id: number;
  subject_name: string;
  subject_code: string;
  grade_level: number;
  semester_code: string;
  code: string;
  tp_text: string;
  atp_order: number;
  prerequisite_tp: string;
  graduate_profile: string;
}

interface ReferenceItem {
  id: number;
  subject_name: string | null;
  title: string;
  author_or_publisher: string;
  ref_type: string;
  publish_year: number;
  source_url: string;
  verification_status: string;
  last_updated: string;
}

export const CurriculumCenterView: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [gradeFilter, setGradeFilter] = useState<number | 'ALL'>('ALL');
  const [activeTab, setActiveTab] = useState<'docs' | 'cp' | 'atp' | 'refs'>('docs');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<{
    documents: CurriculumDoc[];
    outcomes: OutcomeItem[];
    objectives: ObjectiveItem[];
    references: ReferenceItem[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAddRef, setShowAddRef] = useState(false);
  const [refTitle, setRefTitle] = useState('');
  const [refAuthor, setRefAuthor] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refStatus, setRefStatus] = useState('Terverifikasi Resmi');

  const fetchCurriculum = () => {
    setLoading(true);
    const q = gradeFilter === 'ALL' ? '' : `?grade=${gradeFilter}`;
    api
      .get<{
        documents: CurriculumDoc[];
        outcomes: OutcomeItem[];
        objectives: ObjectiveItem[];
        references: ReferenceItem[];
      }>(`/api/curriculum${q}`)
      .then(setData)
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCurriculum();
  }, [gradeFilter]);

  const handleAddReference = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/api/curriculum/references', {
      title: refTitle,
      author_or_publisher: refAuthor,
      ref_type: 'Referensi Kurikulum / Buku',
      publish_year: 2026,
      source_url: refUrl,
      verification_status: refUrl ? refStatus : 'Memerlukan Verifikasi Guru',
    });
    setRefTitle('');
    setRefAuthor('');
    setRefUrl('');
    setShowAddRef(false);
    fetchCurriculum();
  };

  const canManage = user.role_code === 'ADMIN' || user.role_code === 'GURU';

  return (
    <div className="space-y-6">
      {/* Header Banner with Research Image */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-blue-700">Research &amp; Curriculum Center · Fase D SMP</p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Pusat Riset Kurikulum &amp; Referensi Resmi</h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-2xl">
              Repositori terverifikasi dokumen regulasi Kemendikdasmen, Capaian Pembelajaran (CP) terbaru berdasarkan
              Keputusan Kepala BSKAP Nomor 046/H/KR/2025, perubahan CP Pendidikan Agama berdasarkan Keputusan Kepala
              BKPDM Nomor 020 Tahun 2026, Permendikdasmen Nomor 13 Tahun 2025, serta Alur Tujuan Pembelajaran (ATP)
              berjenjang untuk Kelas VII, VIII, dan IX.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['docs', 'cp', 'atp', 'refs'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setActiveTab(t)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'docs' && 'Dokumen Regulasi'}
                  {t === 'cp' && 'Capaian Pembelajaran (CP)'}
                  {t === 'atp' && 'Pemetaan ATP VII–IX'}
                  {t === 'refs' && 'Referensi Sumber'}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="h-48 lg:h-auto border-t lg:border-t-0 lg:border-l border-slate-200">
          <img
            src="/src/assets/images/banner_research_center_1796752901642.jpg"
            alt="Meja riset dokumen kurikulum dan buku teks pembelajaran SMP"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <FileSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari mata pelajaran, nomor SK, atau tujuan pembelajaran..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'atp' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['ALL', 7, 8, 9] as const).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    gradeFilter === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {g === 'ALL' ? 'Semua Kelas' : `Kelas ${g === 7 ? 'VII' : g === 8 ? 'VIII' : 'IX'}`}
                </button>
              ))}
            </div>
          )}
          {activeTab === 'refs' && canManage && (
            <button
              type="button"
              onClick={() => setShowAddRef(!showAddRef)}
              className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Referensi</span>
            </button>
          )}
        </div>
      </div>

      {showAddRef && (
        <form onSubmit={handleAddReference} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Catat Referensi Sumber Pembelajaran Baru</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={refTitle}
              onChange={(e) => setRefTitle(e.target.value)}
              placeholder="Judul buku / artikel ilmiah / panduan resmi"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={refAuthor}
              onChange={(e) => setRefAuthor(e.target.value)}
              placeholder="Penulis / Instansi penerbit"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="url"
              value={refUrl}
              onChange={(e) => setRefUrl(e.target.value)}
              placeholder="Tautan URL resmi (kosongkan jika memerlukan verifikasi)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={refStatus}
              onChange={(e) => setRefStatus(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="Terverifikasi Resmi">Terverifikasi Resmi</option>
              <option value="Memerlukan Verifikasi Guru">Memerlukan Verifikasi Guru</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
              Simpan Referensi
            </button>
            <button type="button" onClick={() => setShowAddRef(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg cursor-pointer">
              Batal
            </button>
          </div>
        </form>
      )}

      {loading || !data ? (
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {activeTab === 'docs' && (
            <div className="grid grid-cols-1 gap-4">
              {data.documents
                .filter(
                  (d) =>
                    !search ||
                    d.title.toLowerCase().includes(search.toLowerCase()) ||
                    d.document_number.toLowerCase().includes(search.toLowerCase())
                )
                .map((doc) => (
                  <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-mono text-slate-500">
                        {doc.document_number} · {doc.issuer} · Tahun {doc.publish_year}
                      </p>
                      <h3 className="text-base font-bold text-slate-900">{doc.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{doc.summary}</p>
                      <p className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{doc.verification_status} · Diperbarui {doc.last_updated}</span>
                      </p>
                    </div>
                    <a
                      href={doc.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span>Buka Sumber</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
            </div>
          )}

          {activeTab === 'cp' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Jenjang</th>
                      <th className="py-3 px-4">Elemen &amp; Rumusan Capaian Pembelajaran (Fase D)</th>
                      <th className="py-3 px-4">Regulasi Acuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.outcomes
                      .filter(
                        (o) =>
                          !search ||
                          o.subject_name.toLowerCase().includes(search.toLowerCase()) ||
                          o.cp_text.toLowerCase().includes(search.toLowerCase())
                      )
                      .map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/60 align-top">
                          <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            {o.subject_name}
                            <span className="block text-xs font-mono text-slate-500 font-normal mt-0.5">{o.subject_code}</span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            Kelas {o.grade_restriction.replace('7', 'VII').replace('8', 'VIII').replace('9', 'IX')}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 leading-relaxed">
                            <p className="text-xs font-semibold text-blue-700 mb-1">{o.element_name}</p>
                            <p>{o.cp_text}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">{o.document_number}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'atp' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Kode TP</th>
                      <th className="py-3 px-4">Kelas / Sem</th>
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Tujuan Pembelajaran &amp; Materi Prasyarat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {data.objectives
                      .filter(
                        (obj) =>
                          !search ||
                          obj.subject_name.toLowerCase().includes(search.toLowerCase()) ||
                          obj.tp_text.toLowerCase().includes(search.toLowerCase()) ||
                          obj.code.toLowerCase().includes(search.toLowerCase())
                      )
                      .map((obj) => (
                        <tr key={obj.id} className="hover:bg-slate-50/60 align-top">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                            {obj.code}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                            Kelas {obj.grade_level === 7 ? 'VII' : obj.grade_level === 8 ? 'VIII' : 'IX'} · {obj.semester_code}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{obj.subject_name}</td>
                          <td className="py-3 px-4 text-slate-700">
                            <p>{obj.tp_text}</p>
                            <p className="text-xs text-slate-500 mt-1">Prasyarat: {obj.prerequisite_tp}</p>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'refs' && (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {data.references.map((r) => (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <BookCheck className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>{r.title}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {r.author_or_publisher} · {r.ref_type} · Tahun {r.publish_year} · Status: {r.verification_status}
                    </p>
                  </div>
                  {r.source_url ? (
                    <a
                      href={r.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>Lihat Sumber</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs font-medium text-amber-700">Memerlukan Verifikasi Guru</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
