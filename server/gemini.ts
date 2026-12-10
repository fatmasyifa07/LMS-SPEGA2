import { GoogleGenAI, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askStudentLearningAssistant(params: {
  studentName: string;
  gradeLevel: number;
  subjectName: string;
  chapterTitle: string;
  approvedContext: string;
  mode: 'penjelasan' | 'rangkuman' | 'latihan' | 'pembahasan' | 'remedial' | 'pengayaan';
  userQuestion: string;
  hasActiveExam: boolean;
}): Promise<string> {
  const ai = getGeminiClient();

  const examGuard = params.hasActiveExam
    ? 'PERINGATAN KETAT: Siswa saat ini memiliki asesmen/ujian yang sedang berlangsung (active exam). Anda DILARANG KERAS memberikan kunci jawaban, jawaban langsung, atau menyelesaikan soal ujian yang sedang berlangsung. Hanya berikan penjelasan konsep dasar.'
    : 'Bantu siswa memahami konsep secara bertahap menggunakan metode Socratic dan contoh kontekstual.';

  const systemInstruction = `Anda adalah Asisten Belajar AI untuk ${params.studentName} (Siswa Kelas ${params.gradeLevel} SMP di Indonesia) pada mata pelajaran ${params.subjectName}, Bab "${params.chapterTitle}".
Gunakan bahasa Indonesia yang komunikatif, ramah, jelas, dan sesuai usia siswa SMP.
Gunakan HANYA konteks materi resmi yang telah disetujui guru berikut ini sebagai rujukan utama:
---
${params.approvedContext.slice(0, 6000)}
---
${examGuard}
Jika pertanyaan siswa di luar konteks materi atau belum terverifikasi sumbernya, sampaikan dengan jujur agar siswa berkonsultasi dengan guru pengampu.`;

  const modePromptMap: Record<typeof params.mode, string> = {
    penjelasan: `Jelaskan kembali konsep berikut dengan bahasa yang lebih sederhana dan berikan 1 contoh kehidupan sehari-hari: ${params.userQuestion}`,
    rangkuman: `Buat rangkuman terstruktur dalam poin-poin inti yang mudah dipahami siswa SMP dari materi bab ini. Fokus: ${params.userQuestion}`,
    latihan: `Buat 3 soal latihan tambahan beserta petunjuk langkah pengerjaan (tanpa membocorkan soal ujian aktif) tentang: ${params.userQuestion}`,
    pembahasan: `Berikan pembahasan konsep dan langkah penyelesaian untuk pertanyaan latihan berikut: ${params.userQuestion}`,
    remedial: `Berikan panduan belajar remedial bertahap dari konsep paling mendasar untuk membantu siswa memahami: ${params.userQuestion}`,
    pengayaan: `Berikan materi pengayaan dan tantangan berpikir tingkat tinggi (HOTS) untuk memperdalam pemahaman tentang: ${params.userQuestion}`,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: modePromptMap[params.mode] || params.userQuestion,
    config: {
      systemInstruction,
    },
  });

  return response.text || 'Maaf, respons asisten belum dapat dihasilkan.';
}

export async function generateTeacherDraft(params: {
  draftType: 'Materi' | 'LKPD' | 'Soal' | 'Rubrik' | 'Riset';
  subjectName: string;
  gradeLevel: number;
  semester: string;
  topic: string;
  cpReference: string;
}): Promise<Record<string, unknown>> {
  const ai = getGeminiClient();

  const systemInstruction = `Anda adalah tim Instructional Designer, Curriculum Developer Indonesia (mengacu SK BSKAP No. 046/H/KR/2025, SK BKPDM No. 020 Tahun 2026 untuk Pendidikan Agama, dan Permendikdasmen No. 13 Tahun 2025), dan Educational Assessment Specialist untuk jenjang SMP (Fase D).
Semua hasil rancangan WAJIB akurat untuk Kelas ${params.gradeLevel} SMP Semester ${params.semester} mata pelajaran ${params.subjectName}.
Jangan mengarang tautan atau kutipan buku palsu; jika referensi spesifik belum diverifikasi, tulis status "Memerlukan Verifikasi Guru".`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Buatkan draf ${params.draftType} lengkap untuk mata pelajaran ${params.subjectName} Kelas ${params.gradeLevel} Semester ${params.semester} dengan topik "${params.topic}". Acuan CP: ${params.cpReference}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                content: { type: Type.STRING },
              },
            },
          },
          questions_or_criteria: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                detail: { type: Type.STRING },
                answer_or_max_score: { type: Type.STRING },
              },
            },
          },
          verification_note: { type: Type.STRING },
        },
      },
    },
  });

  const raw = (response.text || '{}').trim();
  return JSON.parse(raw) as Record<string, unknown>;
}
