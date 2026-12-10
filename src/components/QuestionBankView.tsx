import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { api, downloadTextFile } from '../api';
import { AuthUser, QuestionItem } from '../types';

interface BankRow {
  id: number;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  grade_level: number;
  semester_code: string;
  title: string;
  question_count: number;
}

export const QuestionBankView: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [banks, setBanks] = useState<BankRow[]>([]);
  const [selectedBankId, setSelectedBankId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [gradeFilter, setGradeFilter] = useState<number | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  // Add Question Form
  const [showAdd, setShowAdd] = useState(false);
  const [qType, setQType] = useState<'PG' | 'PG_KOMPLEKS' | 'BENAR_SALAH' | 'ISIAN_SINGKAT' | 'URAIAN'>('PG');
  const [qDiff, setQDiff] = useState<'Mudah' | 'Sedang' | 'Sulit'>('Sedang');
  const [qTp, setQTp] = useState('TP.1');
  const [qComp, setQComp] = useState('Penalaran & Pemecahan Masalah');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState('Opsi A\nOpsi B\nOpsi C\nOpsi D');
  const [qKey, setQKey] = useState('Opsi A');
  const [qExp, setQExp] = useState('');

  // Import GIFT
  const [showImport, setShowImport] = useState(false);
  const [giftText, setGiftText] = useState(
    '::Contoh_GIFT:: Manakah satuan SI untuk besaran panjang? { =Meter ~Kilometer ~Sentimeter ~Inci }\n\n::Contoh_BS:: Bumi mengelilingi Matahari. {TRUE}'
  );

  const loadBanks = () => {
    setLoading(true);
    const q = gradeFilter === 'ALL' ? '' : `?grade=${gradeFilter}`;
    api
      .get<{ banks: BankRow[] }>(`/api/question-banks${q}`)
      .then((res) => {
        setBanks(res.banks);
        if (res.banks.length > 0 && !res.banks.some((b) => b.id === selectedBankId)) {
          setSelectedBankId(res.banks[0].id);
        }
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  const loadQuestions = (bankId: number) => {
    api
      .get<{ questions: QuestionItem[] }>(`/api/question-banks/${bankId}/questions`)
      .then((res) => {
        setQuestions(res.questions);
      })
      .catch(() => null);
  };

  useEffect(() => {
    loadBanks();
  }, [gradeFilter]);

  useEffect(() => {
    if (selectedBankId) {
      loadQuestions(selectedBankId);
    }
  }, [selectedBankId]);

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankId) return;
    const optsArray =
      qType === 'PG' || qType === 'PG_KOMPLEKS'
        ? qOpts
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : qType === 'BENAR_SALAH'
        ? ['Benar', 'Salah']
        : [];
    const ansKey =
      qType === 'PG_KOMPLEKS'
        ? qKey
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : qKey;

    await api.post('/api/questions', {
      bank_id: selectedBankId,
      tp_code: qTp,
      question_type: qType,
      difficulty: qDiff,
      competency: qComp,
      indicator: `Indikator ${qTp}`,
      prompt: qPrompt,
      options: optsArray,
      answer_key: ansKey,
      explanation: qExp,
    });
    setQPrompt('');
    setQExp('');
    setShowAdd(false);
    setMessage('Butir soal baru berhasil ditambahkan ke bank soal.');
    loadQuestions(selectedBankId);
    loadBanks();
  };

  const handleDelete = async (qid: number) => {
    await api.delete(`/api/questions/${qid}`);
    if (selectedBankId) loadQuestions(selectedBankId);
    loadBanks();
  };

  const handleImportGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBankId) return;
    const res = await api.post<{ importedCount: number }>(`/api/question-banks/${selectedBankId}/import`, { giftText });
    setShowImport(false);
    setMessage(`Berhasil mengimpor ${res.importedCount} butir soal format GIFT Moodle.`);
    loadQuestions(selectedBankId);
    loadBanks();
  };

  const canModify = user.role_code === 'ADMIN' || user.role_code === 'GURU';

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sistem Bank Soal Terpusat</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pengelolaan butir soal multi-format (PG, PG Kompleks, Benar/Salah, Menjodohkan, Isian Singkat, Uraian) kompatibel Moodle XML &amp; GIFT.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['ALL', 7, 8, 9] as const).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                gradeFilter === g ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {g === 'ALL' ? 'Semua Kelas' : `Kelas ${g === 7 ? 'VII' : g === 8 ? 'VIII' : 'IX'}`}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 max-h-[70vh] overflow-y-auto">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2">Kategori Bank Soal</h2>
          {loading ? (
            <div className="h-32 bg-slate-100 rounded-lg animate-pulse" />
          ) : (
            banks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBankId(b.id)}
                className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  selectedBankId === b.id
                    ? 'bg-blue-50 border-blue-200 text-blue-900'
                    : 'bg-white border-transparent hover:bg-slate-50 text-slate-800'
                }`}
              >
                <p className="text-xs font-mono text-slate-500">
                  {b.subject_code} · Kelas {b.grade_level === 7 ? 'VII' : b.grade_level === 8 ? 'VIII' : 'IX'}
                </p>
                <p className="text-sm font-semibold mt-0.5 leading-snug">{b.subject_name}</p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">{b.question_count} butir soal</p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-3 space-y-4">
          {selectedBankId && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowAdd(!showAdd)}
                        className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Soal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowImport(!showImport)}
                        className="px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Impor GIFT</span>
                      </button>
                    </>
                  )}
                </div>

                {canModify && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadTextFile(`/api/question-banks/${selectedBankId}/export?format=xml`, `bank_soal_${selectedBankId}_moodle.xml`)}
                      className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ekspor Moodle XML</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(`/api/question-banks/${selectedBankId}/export?format=gift`, `bank_soal_${selectedBankId}.gift.txt`)}
                      className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ekspor GIFT</span>
                    </button>
                  </div>
                )}
              </div>

              {showImport && (
                <form onSubmit={handleImportGift} className="bg-white border border-blue-200 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Impor Soal Format Moodle GIFT</h3>
                  <textarea
                    rows={5}
                    value={giftText}
                    onChange={(e) => setGiftText(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                      Proses Impor GIFT
                    </button>
                    <button type="button" onClick={() => setShowImport(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-lg cursor-pointer">
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {showAdd && (
                <form onSubmit={handleAddQuestion} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">Tambah Butir Soal Baru</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <select
                      value={qType}
                      onChange={(e) => setQType(e.target.value as typeof qType)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    >
                      <option value="PG">Pilihan Ganda</option>
                      <option value="PG_KOMPLEKS">PG Kompleks</option>
                      <option value="BENAR_SALAH">Benar / Salah</option>
                      <option value="ISIAN_SINGKAT">Isian Singkat</option>
                      <option value="URAIAN">Uraian</option>
                    </select>
                    <select
                      value={qDiff}
                      onChange={(e) => setQDiff(e.target.value as typeof qDiff)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    >
                      <option value="Mudah">Mudah</option>
                      <option value="Sedang">Sedang</option>
                      <option value="Sulit">Sulit</option>
                    </select>
                    <input
                      type="text"
                      value={qTp}
                      onChange={(e) => setQTp(e.target.value)}
                      placeholder="Kode TP (misal IPA.7.1)"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={qComp}
                      onChange={(e) => setQComp(e.target.value)}
                      placeholder="Kompetensi yang diukur"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Tulis pertanyaan yang menuntut pemahaman, penerapan, atau penalaran..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  {(qType === 'PG' || qType === 'PG_KOMPLEKS') && (
                    <textarea
                      rows={4}
                      value={qOpts}
                      onChange={(e) => setQOpts(e.target.value)}
                      placeholder="Pilihan jawaban (satu opsi per baris)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={qKey}
                      onChange={(e) => setQKey(e.target.value)}
                      placeholder={qType === 'PG_KOMPLEKS' ? 'Pisahkan kunci dengan koma' : 'Kunci jawaban'}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={qExp}
                      onChange={(e) => setQExp(e.target.value)}
                      placeholder="Pembahasan singkat soal"
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer">
                      Simpan Butir Soal
                    </button>
                    <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-lg cursor-pointer">
                      Batal
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-mono text-slate-500">
                        #{idx + 1} · {q.question_type} · {q.difficulty} · {q.tp_code} · {q.competency}
                      </p>
                      {canModify && (
                        <button
                          type="button"
                          onClick={() => handleDelete(q.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                          title="Hapus soal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                    <p className="text-xs text-slate-600">
                      <strong>Kunci:</strong> {q.answer_key_json} · <strong>Pembahasan:</strong> {q.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
