import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, X, XCircle } from 'lucide-react';
import { api } from '../api';
import { AuthUser, QuestionItem } from '../types';

interface QuizInfo {
  id: number;
  title: string;
  assessment_kind: string;
  description: string;
  time_limit_minutes: number;
  max_attempts: number;
}

interface QuizAttempt {
  id: number;
  attempt_number: number;
  student_name?: string;
  nisn?: string;
  auto_score: number;
  manual_score: number | null;
  total_score: number;
  needs_manual_grading: number;
  status: string;
  teacher_feedback: string | null;
  submitted_at: string;
}

interface QuizModalProps {
  quizId: number;
  user: AuthUser;
  onClose: () => void;
  onUpdated: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({ quizId, user, onClose, onUpdated }) => {
  const [quiz, setQuiz] = useState<QuizInfo | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    autoScore: number;
    status: string;
    hasEssay: boolean;
    feedbackItems: Array<{ questionId: number; correct: boolean | null; explanation: string; key: unknown }>;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [manualGrades, setManualGrades] = useState<Record<number, { score: string; feedback: string }>>({});

  const loadQuiz = () => {
    setLoading(true);
    api
      .get<{ quiz: QuizInfo; questions: QuestionItem[]; attempts: QuizAttempt[] }>(`/api/quizzes/${quizId}`)
      .then((res) => {
        setQuiz(res.quiz);
        setQuestions(res.questions);
        setAttempts(res.attempts);
        setSecondsLeft((res.quiz.time_limit_minutes || 25) * 60);
        const mg: Record<number, { score: string; feedback: string }> = {};
        (res.attempts || []).forEach((a) => {
          mg[a.id] = {
            score: a.manual_score !== null ? String(a.manual_score) : '85',
            feedback: a.teacher_feedback || '',
          };
        });
        setManualGrades(mg);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQuiz();
  }, [quizId]);

  useEffect(() => {
    if (user.role_code !== 'SISWA' || result || loading || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [user.role_code, result, loading, secondsLeft]);

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<{
        autoScore: number;
        status: string;
        hasEssay: boolean;
        feedbackItems: Array<{ questionId: number; correct: boolean | null; explanation: string; key: unknown }>;
      }>(`/api/quizzes/${quizId}/submit`, { answers });
      setResult(res);
      loadQuiz();
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim jawaban kuis.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGradeEssay = async (attemptId: number) => {
    const g = manualGrades[attemptId];
    if (!g) return;
    await api.post(`/api/quiz-attempts/${attemptId}/grade`, {
      manual_score: Number(g.score),
      teacher_feedback: g.feedback,
    });
    loadQuiz();
    onUpdated();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading || !quiz) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 w-full max-w-2xl text-sm text-slate-600">Memuat asesmen interaktif...</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-700">
              Asesmen {quiz.assessment_kind} · Maks {quiz.max_attempts}x Percobaan
            </p>
            <h2 className="text-lg font-bold text-slate-900 truncate">{quiz.title}</h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {user.role_code === 'SISWA' && !result && (
              <span className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-mono font-semibold text-slate-800 inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-blue-700" />
                {formatTimer(secondsLeft)}
              </span>
            )}
            <button type="button" onClick={onClose} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          <p className="text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3.5">{quiz.description}</p>

          {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">{error}</div>}

          {result && (
            <div className="p-5 rounded-xl border border-blue-200 bg-blue-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 text-base">Hasil Pengerjaan Kuis</h3>
                <span className="font-mono font-bold text-blue-800 tabular-nums">
                  Skor Otomatis: {result.autoScore}/100 · Status: {result.status}
                </span>
              </div>
              <div className="space-y-2">
                {result.feedbackItems.map((fi, idx) => (
                  <div key={fi.questionId} className="p-3 bg-white border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span>Soal #{idx + 1}</span>
                      {fi.correct === true && (
                        <span className="text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                        </span>
                      )}
                      {fi.correct === false && (
                        <span className="text-red-700 inline-flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" /> Perlu Perbaikan
                        </span>
                      )}
                      {fi.correct === null && <span className="text-amber-700">Menunggu Koreksi Guru</span>}
                    </div>
                    <p className="text-slate-600">{fi.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {user.role_code === 'SISWA' && !result && (
            <form onSubmit={handleSubmitQuiz} className="space-y-5">
              {questions.map((q, idx) => {
                const opts = JSON.parse(q.options_json || '[]') as unknown[];
                return (
                  <div key={q.id} className="p-5 border border-slate-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">
                        Soal {idx + 1} · {q.question_type.replace('_', ' ')}
                      </span>
                      <span>{q.difficulty} · {q.competency}</span>
                    </div>
                    <p className="font-medium text-slate-900 leading-relaxed">{q.prompt}</p>

                    {(q.question_type === 'PG' || q.question_type === 'BENAR_SALAH') && (
                      <div className="space-y-2">
                        {(opts as string[]).map((opt) => (
                          <label
                            key={opt}
                            className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              value={opt}
                              checked={answers[String(q.id)] === opt}
                              onChange={() => setAnswers({ ...answers, [String(q.id)]: opt })}
                            />
                            <span className="text-slate-800">{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {q.question_type === 'PG_KOMPLEKS' && (
                      <div className="space-y-2">
                        <p className="text-xs text-slate-500">Pilih lebih dari satu jawaban yang benar:</p>
                        {(opts as string[]).map((opt) => {
                          const current = (answers[String(q.id)] as string[]) || [];
                          const checked = current.includes(opt);
                          return (
                            <label
                              key={opt}
                              className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [...current, opt]
                                    : current.filter((x) => x !== opt);
                                  setAnswers({ ...answers, [String(q.id)]: next });
                                }}
                              />
                              <span className="text-slate-800">{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {q.question_type === 'MENJODOHKAN' && (
                      <div className="space-y-2">
                        {(opts as Array<{ left: string; right: string }>).map((pair) => {
                          const rightOptions = (opts as Array<{ left: string; right: string }>).map((p) => p.right);
                          const currentMap = (answers[String(q.id)] as Record<string, string>) || {};
                          return (
                            <div key={pair.left} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center p-2 bg-slate-50 rounded-lg">
                              <span className="text-xs font-semibold text-slate-800">{pair.left}</span>
                              <select
                                value={currentMap[pair.left] || ''}
                                onChange={(e) =>
                                  setAnswers({
                                    ...answers,
                                    [String(q.id)]: { ...currentMap, [pair.left]: e.target.value },
                                  })
                                }
                                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                              >
                                <option value="">-- Pilih Pasangan --</option>
                                {rightOptions.map((ro) => (
                                  <option key={ro} value={ro}>{ro}</option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.question_type === 'ISIAN_SINGKAT' && (
                      <input
                        type="text"
                        value={String(answers[String(q.id)] || '')}
                        onChange={(e) => setAnswers({ ...answers, [String(q.id)]: e.target.value })}
                        placeholder="Tuliskan jawaban singkat yang tepat..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    )}

                    {q.question_type === 'URAIAN' && (
                      <textarea
                        rows={3}
                        value={String(answers[String(q.id)] || '')}
                        onChange={(e) => setAnswers({ ...answers, [String(q.id)]: e.target.value })}
                        placeholder="Tuliskan penjelasan lengkap dengan argumen dan langkah logis..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    )}
                  </div>
                );
              })}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {submitting ? 'Memeriksa Jawaban...' : 'Kirim Jawaban Asesmen'}
              </button>
            </form>
          )}

          {/* Riwayat Percobaan & Koreksi Guru */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h3 className="font-bold text-slate-900">Riwayat &amp; Penilaian ({attempts.length})</h3>
            {attempts.length === 0 ? (
              <p className="text-slate-500 text-xs">Belum ada percobaan yang tercatat.</p>
            ) : (
              attempts.map((a) => (
                <div key={a.id} className="p-4 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {a.student_name ? `${a.student_name} (${a.nisn}) · ` : ''}Percobaan #{a.attempt_number}
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      Skor Otomatis: {a.auto_score} · Total: {a.total_score} · {a.status}
                    </span>
                  </div>
                  {(user.role_code === 'GURU' || user.role_code === 'ADMIN') && a.needs_manual_grading === 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end pt-2 border-t border-slate-100">
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">Skor Uraian (0–100)</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={manualGrades[a.id]?.score ?? '85'}
                          onChange={(e) =>
                            setManualGrades({
                              ...manualGrades,
                              [a.id]: { ...manualGrades[a.id], score: e.target.value },
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs text-slate-500 mb-1">Umpan Balik Guru</label>
                        <input
                          type="text"
                          value={manualGrades[a.id]?.feedback ?? ''}
                          onChange={(e) =>
                            setManualGrades({
                              ...manualGrades,
                              [a.id]: { ...manualGrades[a.id], feedback: e.target.value },
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGradeEssay(a.id)}
                        className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Simpan Koreksi
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
