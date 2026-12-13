import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  GitBranch,
  Network,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface Inf9Bab1InteractiveLabProps {
  onOpenLkpd?: () => void;
}

type SectionTab = 'all' | 'peta' | 'pilar' | 'struktur' | 'binary' | 'decision' | 'glosarium';
type ConceptNodeKey = 'bk' | 'pilar' | 'struktur' | 'tree' | 'graph' | 'pencarian' | 'binary' | 'linear' | 'visual';
type TreeNodeKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
type GraphNodeKey = 'Bima' | 'Hasan' | 'Ayu' | 'Rani' | 'Dito';
type GlossaryCat = 'semua' | 'pilar' | 'struktur' | 'cari';

const BS_DATA = [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90] as const;

const CONCEPT_NODES: Record<
  ConceptNodeKey,
  { title: string; desc: string; targetTab: SectionTab; btnLabel: string }
> = {
  bk: {
    title: 'Berpikir Komputasional dalam Analisis Data',
    desc: 'Pendekatan sistematis untuk memecah masalah data yang rumit, mengenali polanya, menyaring intinya, lalu menyusun langkah penyelesaiannya melalui struktur data dan algoritma yang tepat.',
    targetTab: 'pilar',
    btnLabel: 'Pelajari 4 Pilar BK',
  },
  pilar: {
    title: '4 Pilar: Dekomposisi, Pengenalan Pola, Abstraksi, Algoritma',
    desc: 'Keempat proses penalaran ini adalah fondasi sebelum memilih cara menyimpan data (seperti merapikan piring di rak atau mengelompokkan buku di perpustakaan).',
    targetTab: 'pilar',
    btnLabel: 'Buka 4 Pilar & Aturan Tree',
  },
  struktur: {
    title: 'Struktur Data: Tree & Graph',
    desc: 'Aturan penyimpanan dan penghubungan antar simpul data. Tree cocok untuk hierarki dan aturan bertingkat; Graph cocok untuk jaringan dan rute bebas.',
    targetTab: 'struktur',
    btnLabel: 'Bandingkan Tree vs Graph',
  },
  tree: {
    title: 'Struktur Data Tree (Pohon Terbalik)',
    desc: 'Menyimpan data secara hierarkis dari Root di atas hingga Leaf di bawah, tanpa siklus. Digunakan untuk folder komputer, silsilah, dan penelusuran aturan.',
    targetTab: 'struktur',
    btnLabel: 'Eksplorasi Diagram Tree',
  },
  graph: {
    title: 'Struktur Data Graph (Graf / Jaringan)',
    desc: 'Menghubungkan simpul secara bebas dengan panah satu arah atau dua arah serta boleh membentuk siklus. Digunakan untuk jaringan media sosial dan rute transportasi.',
    targetTab: 'struktur',
    btnLabel: 'Eksplorasi Diagram Graph',
  },
  pencarian: {
    title: 'Algoritma Pencarian Data',
    desc: 'Langkah terstruktur untuk menemukan data tertentu dengan efisien: Linear Search memeriksa berurutan dari awal, sedangkan Binary Search memangkas separuh data terurut tiap langkah.',
    targetTab: 'binary',
    btnLabel: 'Coba Simulator Binary Search',
  },
  binary: {
    title: 'Binary Search (Pencarian Biner)',
    desc: 'Bekerja pada data terurut dengan memeriksa titik tengah lalu membuang separuh bagian yang tidak mungkin memuat target. Jauh lebih cepat pada dataset besar.',
    targetTab: 'binary',
    btnLabel: 'Jalankan Step-by-Step',
  },
  linear: {
    title: 'Linear Search (Pencarian Linier)',
    desc: 'Memeriksa elemen satu per satu dari indeks awal sampai target ditemukan atau daftar habis. Praktis untuk data kecil atau data yang masih acak.',
    targetTab: 'decision',
    btnLabel: 'Cek Kriterianya di Decision Tree',
  },
  visual: {
    title: 'Analisis & Visualisasi Data',
    desc: 'Data yang telah tersusun rapi kemudian diolah dan divisualisasikan menggunakan diagram batang, garis, lingkaran, atau pencar agar mudah dibaca dan diambil keputusannya.',
    targetTab: 'decision',
    btnLabel: 'Lihat Pohon Keputusan',
  },
};

const PILLAR_CARDS = [
  {
    num: 1,
    code: 'PILAR 01',
    title: 'Dekomposisi',
    glossId: 'dekomposisi',
    konsep:
      'Memecah persoalan besar yang rumit menjadi sub-masalah kecil yang lebih mudah dikelola, diteliti, dan diselesaikan satu per satu.',
    contoh:
      'Contoh Kelas IX: Memecah masalah pengelolaan sampah sekolah menjadi 3 bagian terpisah: pemilahan jenis sampah, rute truk pengangkut, dan pencatatan bank sampah.',
    accent: 'border-blue-200 bg-blue-50/40',
  },
  {
    num: 2,
    code: 'PILAR 02',
    title: 'Pengenalan Pola',
    glossId: 'pengenalan-pola',
    konsep:
      'Mengamati kesamaan sifat, perulangan, atau hubungan keteraturan antar bagian data untuk memprediksi dan mengelompokkan data secara efisien.',
    contoh:
      'Contoh Kelas IX: Raka mengenali kesamaan jenis buku cerita (dongeng, cerita rakyat, sejarah) untuk menyusunnya ke rak yang sesuai agar mudah ditemukan.',
    accent: 'border-amber-200 bg-amber-50/50',
  },
  {
    num: 3,
    code: 'PILAR 03',
    title: 'Abstraksi',
    glossId: 'abstraksi',
    konsep:
      'Menyaring informasi yang relevan dan mengabaikan detail yang tidak penting sehingga fokus pada inti model atau struktur masalah.',
    contoh:
      'Contoh Kelas IX: Mengubah peta jalan kota yang penuh detail bangunan menjadi titik-titik TPS (simpul) dan jalur jarak antar TPS (sisi) pada struktur Graph.',
    accent: 'border-amber-200 bg-amber-50/50',
  },
  {
    num: 4,
    code: 'PILAR 04',
    title: 'Algoritma',
    glossId: 'algoritma',
    konsep:
      'Merancang urutan instruksi yang logis, terstruktur, dan pasti agar komputer maupun manusia dapat menyelesaikan masalah secara konsisten.',
    contoh:
      'Contoh Kelas IX: Menentukan langkah baku menelusuri pohon aturan "Boleh Main atau Tidak?" atau menjalankan Binary Search pada daftar kode terurut.',
    accent: 'border-blue-200 bg-blue-50/40',
  },
] as const;

const TREE_NODE_INFO: Record<TreeNodeKey, { label: string; detail: string }> = {
  A: {
    label: 'Simpul A · Root (Akar)',
    detail: 'Simpul paling awal di puncak Tree. Tidak memiliki Parent, menjadi induk bagi simpul B, C, dan D.',
  },
  B: {
    label: 'Simpul B · Cabang (Parent & Child)',
    detail: 'Berperan sebagai Child dari simpul A, sekaligus menjadi Parent bagi simpul daun E dan F.',
  },
  C: {
    label: 'Simpul C · Leaf (Daun)',
    detail: 'Simpul paling ujung yang tidak memiliki anak (Child). Induknya (Parent) adalah simpul A.',
  },
  D: {
    label: 'Simpul D · Leaf (Daun)',
    detail: 'Simpul ujung kanan tanpa Child. Induknya (Parent) adalah simpul A.',
  },
  E: {
    label: 'Simpul E · Leaf (Daun)',
    detail: 'Simpul anak (Child) dari simpul B. Tidak punya anak lagi sehingga disebut Leaf.',
  },
  F: {
    label: 'Simpul F · Leaf (Daun)',
    detail: 'Simpul anak (Child) dari simpul B. Berada di kedalaman paling bawah bersama E.',
  },
};

const GRAPH_NODE_INFO: Record<GraphNodeKey, { label: string; detail: string }> = {
  Bima: {
    label: 'Simpul Bima',
    detail: 'Mengikuti akun Hasan dan Rani (panah keluar). Diikuti oleh Dito (panah masuk).',
  },
  Hasan: {
    label: 'Simpul Hasan',
    detail: 'Saling mengikuti dengan Ayu (panah dua arah ↔). Diikuti oleh Bima dan Rani.',
  },
  Ayu: {
    label: 'Simpul Ayu',
    detail: 'Saling mengikuti dengan Hasan (panah dua arah ↔) dan diikuti oleh Rani.',
  },
  Rani: {
    label: 'Simpul Rani',
    detail: 'Mengikuti Hasan dan Ayu, serta diikuti oleh Bima. Membentuk siklus jaringan Bima → Rani → Hasan.',
  },
  Dito: {
    label: 'Simpul Dito',
    detail: 'Mengikuti Bima (panah satu arah). Terhubung ke jaringan meski tidak berada di tingkatan hierarki tertentu.',
  },
};

const GLOSSARY_ITEMS: Array<{ id: string; term: string; cat: Exclude<GlossaryCat, 'semua'>; def: string }> = [
  {
    id: 'berpikir-komputasional',
    term: 'Berpikir Komputasional',
    cat: 'pilar',
    def: 'Metode merumuskan dan memecahkan masalah kompleks secara sistematis agar dapat dijalankan oleh manusia maupun komputer.',
  },
  {
    id: 'dekomposisi',
    term: 'Dekomposisi',
    cat: 'pilar',
    def: 'Memecah masalah besar yang rumit menjadi bagian-bagian kecil yang lebih mudah ditangani.',
  },
  {
    id: 'pengenalan-pola',
    term: 'Pengenalan Pola',
    cat: 'pilar',
    def: 'Menemukan kemiripan atau keteraturan berulang pada sekumpulan data.',
  },
  {
    id: 'abstraksi',
    term: 'Abstraksi',
    cat: 'pilar',
    def: 'Menyaring informasi inti yang penting dan menyisihkan detail yang tidak relevan.',
  },
  {
    id: 'algoritma',
    term: 'Algoritma',
    cat: 'pilar',
    def: 'Urutan langkah logis dan terstruktur untuk menyelesaikan suatu tugas atau masalah.',
  },
  {
    id: 'struktur-data',
    term: 'Struktur Data',
    cat: 'struktur',
    def: 'Cara menyimpan, mengatur, dan menghubungkan data sesuai aturan tertentu agar mudah dikelola dan dicari.',
  },
  {
    id: 'tree',
    term: 'Tree (Pohon)',
    cat: 'struktur',
    def: 'Struktur data hierarkis berbentuk pohon terbalik yang menghubungkan simpul dari akar ke daun tanpa siklus.',
  },
  {
    id: 'root',
    term: 'Root (Akar)',
    cat: 'struktur',
    def: 'Simpul paling awal (puncak) dalam struktur data Tree yang tidak memiliki induk.',
  },
  {
    id: 'parent-child',
    term: 'Parent & Child',
    cat: 'struktur',
    def: 'Parent adalah simpul induk yang membawahi simpul lain; Child adalah simpul anak di bawah Parent.',
  },
  {
    id: 'leaf',
    term: 'Leaf (Daun)',
    cat: 'struktur',
    def: 'Simpul paling ujung pada struktur Tree yang tidak memiliki simpul anak (Child).',
  },
  {
    id: 'graph',
    term: 'Graph (Graf)',
    cat: 'struktur',
    def: 'Struktur data non-hierarkis berupa jaringan simpul dan jalur yang dapat satu arah, dua arah, maupun bersiklus.',
  },
  {
    id: 'simpul-sisi',
    term: 'Simpul & Sisi (Node & Edge)',
    cat: 'struktur',
    def: 'Simpul adalah titik penyimpan objek/data, sedangkan sisi adalah garis penghubung hubungan antar simpul.',
  },
  {
    id: 'binary-search',
    term: 'Binary Search',
    cat: 'cari',
    def: 'Algoritma pencarian pada data terurut dengan membagi rentang pencarian menjadi dua bagian di tiap langkah.',
  },
  {
    id: 'linear-search',
    term: 'Linear Search',
    cat: 'cari',
    def: 'Algoritma pencarian berurutan yang memeriksa data satu per satu dari awal hingga ketemu.',
  },
  {
    id: 'decision-tree',
    term: 'Decision Tree (Pohon Keputusan)',
    cat: 'cari',
    def: 'Struktur Tree yang dipakai untuk memetakan aturan syarat dan menelusuri keputusan akhir.',
  },
];

interface BinaryStep {
  stepNum: number;
  low: number;
  high: number;
  mid: number;
  procStep: 1 | 2 | 3 | 4;
  found: boolean;
  done: boolean;
  narration: string;
}

function computeBinaryTrace(target: number): BinaryStep[] {
  const steps: BinaryStep[] = [];
  let low = 0;
  let high = BS_DATA.length - 1;
  let stepNum = 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midVal = BS_DATA[mid];

    if (midVal === target) {
      steps.push({
        stepNum,
        low,
        high,
        mid,
        procStep: 4,
        found: true,
        done: true,
        narration: `Langkah ${stepNum}: Periksa indeks tengah Mid = ${mid} (nilai ${midVal}). Cocok dengan target ${target}. Data ditemukan dalam ${stepNum} kali pengecekan.`,
      });
      return steps;
    } else if (midVal < target) {
      steps.push({
        stepNum,
        low,
        high,
        mid,
        procStep: 3,
        found: false,
        done: false,
        narration: `Langkah ${stepNum}: Mid = ${mid} bernilai ${midVal} (lebih kecil dari ${target}). Buang separuh kiri (indeks 0–${mid}), geser Low menjadi ${mid + 1}.`,
      });
      low = mid + 1;
    } else {
      steps.push({
        stepNum,
        low,
        high,
        mid,
        procStep: 3,
        found: false,
        done: false,
        narration: `Langkah ${stepNum}: Mid = ${mid} bernilai ${midVal} (lebih besar dari ${target}). Buang separuh kanan (indeks ${mid}–10), geser High menjadi ${mid - 1}.`,
      });
      high = mid - 1;
    }
    stepNum += 1;
  }

  steps.push({
    stepNum: stepNum - 1,
    low,
    high,
    mid: -1,
    procStep: 4,
    found: false,
    done: true,
    narration: `Selesai setelah ${stepNum - 1} langkah: Low (${low}) melewati High (${high}). Target ${target} tidak ada di dalam daftar.`,
  });
  return steps;
}

export const Inf9Bab1InteractiveLab: React.FC<Inf9Bab1InteractiveLabProps> = ({ onOpenLkpd }) => {
  const [activeTab, setActiveTab] = useState<SectionTab>('all');

  // 01. Concept Map
  const [selectedConcept, setSelectedConcept] = useState<ConceptNodeKey>('bk');

  // 02. Pillars & Rule Tree (Gambar 1.11)
  const [pillarModes, setPillarModes] = useState<Record<number, 'konsep' | 'contoh'>>({
    1: 'konsep',
    2: 'konsep',
    3: 'konsep',
    4: 'konsep',
  });
  const [ruleCond, setRuleCond] = useState({ pr: true, chore: true, weather: true });

  // 03. Tree vs Graph
  const [selectedTreeNode, setSelectedTreeNode] = useState<TreeNodeKey>('B');
  const [selectedGraphNode, setSelectedGraphNode] = useState<GraphNodeKey>('Hasan');

  // 04. Binary Search Simulator
  const [bsTargetInput, setBsTargetInput] = useState<string>('64');
  const [bsTarget, setBsTarget] = useState<number>(64);
  const [bsStepIndex, setBsStepIndex] = useState<number>(0);
  const [bsAutoPlaying, setBsAutoPlaying] = useState<boolean>(false);

  const bsTraceSteps = useMemo(() => computeBinaryTrace(bsTarget), [bsTarget]);

  useEffect(() => {
    if (!bsAutoPlaying) return;
    const timer = window.setInterval(() => {
      setBsStepIndex((prev) => {
        if (prev < bsTraceSteps.length - 1) return prev + 1;
        setBsAutoPlaying(false);
        return prev;
      });
    }, 1250);
    return () => window.clearInterval(timer);
  }, [bsAutoPlaying, bsTraceSteps.length]);

  const handleSetBinaryTarget = (val: number) => {
    setBsAutoPlaying(false);
    const clamped = Math.max(1, Math.min(99, Math.round(val) || 1));
    setBsTarget(clamped);
    setBsTargetInput(String(clamped));
    setBsStepIndex(0);
  };

  // 05. Decision Tree
  const [dtShape, setDtShape] = useState<'list' | 'tree' | 'graph'>('list');
  const [dtSorted, setDtSorted] = useState<boolean>(true);
  const [dtFrequent, setDtFrequent] = useState<boolean>(true);
  const [dtScenario, setDtScenario] = useState<string>('kamus');

  const applyScenario = (key: 'kamus' | 'absen' | 'folder' | 'rute') => {
    setDtScenario(key);
    if (key === 'kamus') {
      setDtShape('list');
      setDtSorted(true);
      setDtFrequent(true);
    } else if (key === 'absen') {
      setDtShape('list');
      setDtSorted(false);
      setDtFrequent(false);
    } else if (key === 'folder') {
      setDtShape('tree');
      setDtSorted(true);
      setDtFrequent(true);
    } else {
      setDtShape('graph');
      setDtSorted(false);
      setDtFrequent(true);
    }
  };

  const dtOutcome = useMemo(() => {
    if (dtShape === 'tree') {
      return {
        trail: ['Bentuk: Hierarki', 'Cabang: Struktur Tree'],
        title: 'Penelusuran Tree (Root → Leaf)',
        why: 'Data memiliki hubungan induk–anak bertingkat atau sekumpulan syarat bersyarat. Menelusuri dari akar ke daun jauh lebih cepat daripada mengecek semua kemungkinan secara datar.',
        example:
          'Mencari berkas di dalam subfolder komputer atau menentukan keputusan "Boleh Main / Tidak" berdasarkan aturan berjenjang.',
      };
    }
    if (dtShape === 'graph') {
      return {
        trail: ['Bentuk: Jaringan / Rute', 'Cabang: Struktur Graph'],
        title: 'Penelusuran Graph (Jalur Antar Simpul)',
        why: 'Data tidak memiliki puncak hierarki tunggal dan dapat membentuk jalur dua arah maupun siklus. Penelusuran jaringan memeriksa keterhubungan dan jalur terpendek antar simpul.',
        example: 'Mencari rute terpendek truk pengangkut sampah antar TPS atau melacak jaringan saling mengikuti di media sosial.',
      };
    }
    if (dtSorted && dtFrequent) {
      return {
        trail: ['Daftar Linier', 'Terurut: Ya', 'Skala Besar / Berulang: Ya'],
        title: 'Gunakan Binary Search',
        why: 'Karena data sudah urut dan cukup besar/sering dicari, memangkas separuh data di tiap langkah memberikan efisiensi sangat tinggi dibandingkan pengecekan satu per satu.',
        example: 'Mencari entri kata dalam kamus digital 10.000 kata atau mencari kode buku di rak perpustakaan bernomor urut.',
      };
    }
    if (dtSorted && !dtFrequent) {
      return {
        trail: ['Daftar Linier', 'Terurut: Ya', 'Skala Kecil / 1x: Ya'],
        title: 'Linear Search atau Binary Search Tetap Praktis',
        why: 'Pada daftar sangat pendek (di bawah 10 data) yang hanya dicari sekali, memeriksa langsung dengan Linear Search sudah cepat dan sederhana.',
        example: 'Mencari satu nama teman di daftar piket harian kelas yang berisi 6 siswa.',
      };
    }
    if (!dtSorted && dtFrequent) {
      return {
        trail: ['Daftar Linier', 'Terurut: Belum', 'Dicari Berulang: Ya'],
        title: 'Urutkan Dahulu, Lalu Binary Search',
        why: 'Biaya mengurutkan data di awal akan terbayar lunas karena seluruh pencarian berikutnya berjalan secepat Binary Search tanpa memindai ulang dari awal.',
        example: 'Daftar nilai ujian 500 siswa yang awalnya acak, lalu diurutkan agar guru bisa mencari nilai siswa berkali-kali dengan instan.',
      };
    }
    return {
      trail: ['Daftar Linier', 'Terurut: Belum', 'Cari Sekali Saja'],
      title: 'Gunakan Linear Search',
      why: 'Mengurutkan data acak hanya untuk 1 kali pencarian justru memakan waktu lebih lama. Lebih efisien memeriksa satu per satu dari indeks awal sampai ketemu.',
      example: 'Mencari satu nomor absen dari secarik daftar kehadiran acak yang hanya digunakan sekali.',
    };
  }, [dtShape, dtSorted, dtFrequent]);

  // 06. Glossary & Readiness
  const [glossaryCat, setGlossaryCat] = useState<GlossaryCat>('semua');
  const [glossaryQuery, setGlossaryQuery] = useState<string>('');
  const [highlightedGlossId, setHighlightedGlossId] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<'pillars' | 'tree' | 'graph' | 'search', number>>({
    pillars: 0,
    tree: 0,
    graph: 0,
    search: 0,
  });
  const [reflectNote, setReflectNote] = useState<string>('');
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const focusGlossaryTerm = (termId: string) => {
    setGlossaryCat('semua');
    setGlossaryQuery('');
    setHighlightedGlossId(termId);
    if (activeTab !== 'all' && activeTab !== 'glosarium') {
      setActiveTab('glosarium');
    }
  };

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return GLOSSARY_ITEMS.filter((item) => {
      const matchCat = glossaryCat === 'semua' || item.cat === glossaryCat;
      const matchQ = !q || item.term.toLowerCase().includes(q) || item.def.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [glossaryCat, glossaryQuery]);

  // Rule Tracing outcome
  const ruleOutcome = useMemo(() => {
    if (!ruleCond.pr) {
      return {
        allowed: false,
        steps: ['Root: Cek PR', 'Cabang: Belum Selesai', 'Leaf: Tidak Boleh Main'],
        explanation: 'Cabang langsung berhenti di simpul daun pertama karena syarat utama (PR selesai) belum terpenuhi.',
      };
    }
    if (!ruleCond.chore) {
      return {
        allowed: false,
        steps: ['Root: Cek PR', 'PR Selesai (Ya)', 'Cek Tugas Rumah', 'Cabang: Belum Beres', 'Leaf: Tidak Boleh Main'],
        explanation: 'PR sudah selesai, tetapi penelusuran berlanjut ke simpul anak Tugas Rumah yang bernilai Tidak.',
      };
    }
    if (!ruleCond.weather) {
      return {
        allowed: false,
        steps: ['Root: Cek PR', 'PR Selesai', 'Tugas Beres', 'Cek Cuaca', 'Hujan (Tidak Cerah)', 'Leaf: Tidak Boleh Main'],
        explanation: 'Kedua tugas sudah beres, namun pada simpul aturan terakhir cuaca tidak cerah sehingga hasil tetap Tidak Boleh Main.',
      };
    }
    return {
      allowed: true,
      steps: ['Root: Cek PR', 'PR Selesai', 'Tugas Beres', 'Cuaca Cerah', 'Leaf: Boleh Main'],
      explanation: 'Seluruh kondisi dari simpul akar hingga simpul daun bernilai Ya — keputusan akhir yang terpenuhi adalah Boleh Main.',
    };
  }, [ruleCond]);

  const currentBs = bsTraceSteps[Math.min(bsStepIndex, bsTraceSteps.length - 1)];
  const activeProcStep = bsStepIndex === 0 && !currentBs.done ? 2 : currentBs.procStep;
  const linearChecks = (() => {
    const idx = BS_DATA.indexOf(bsTarget as (typeof BS_DATA)[number]);
    return idx !== -1 ? idx + 1 : BS_DATA.length;
  })();

  const readinessPct = Math.min(
    100,
    (ratings.pillars + ratings.tree + ratings.graph + ratings.search) * 5 + (reflectNote.trim().length >= 10 ? 20 : 0)
  );

  const exportReflectionTxt = () => {
    const lines = [
      'JURNAL REFLEKSI MANDIRI — INFORMATIKA KELAS IX (BAB I)',
      'Materi: Berpikir Komputasional dalam Analisis Data',
      `Indeks Kesiapan: ${readinessPct}%`,
      '',
      `1. 4 Pilar Berpikir Komputasional: ${ratings.pillars || '-'}/4`,
      `2. Struktur Data Tree & Aturan: ${ratings.tree || '-'}/4`,
      `3. Struktur Data Graph & Jaringan: ${ratings.graph || '-'}/4`,
      `4. Binary Search & Decision Tree: ${ratings.search || '-'}/4`,
      '',
      'Catatan Intisari / Rancangan Tree & Graph:',
      reflectNote.trim() || '(Belum diisi)',
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'refleksi-bab1-informatika-kelas9.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadMsg('Catatan refleksi berhasil diunduh (.txt).');
  };

  const showSection = (tab: Exclude<SectionTab, 'all'>) => activeTab === 'all' || activeTab === tab;

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      {/* MASTHEAD VISUAL INTERAKTIF */}
      <div className="bg-[#f7f3ea] border-b-2 border-[#1d2a5a] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1d2a5a]/25">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#1d2a5a]">
            MODUL VISUAL INTERAKTIF · INFORMATIKA KELAS IX · BAB I · ELEMEN BK
          </p>
          {onOpenLkpd && (
            <button
              type="button"
              onClick={onOpenLkpd}
              className="px-3.5 py-2 bg-[#1d2a5a] hover:bg-[#006aa8] text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Buka LKPD 1 Interaktif</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#1d2a5a] tracking-tight leading-tight">
              Berpikir Komputasional dalam Analisis Data
            </h3>
            <p className="text-sm text-[#3d4775] leading-relaxed">
              Mengapa piring di rak dapur disusun berjajar menyamping alih-alih ditumpuk sembarangan? Di bab ini, kamu belajar mengatur informasi rumit menjadi{' '}
              <span className="bg-[#ffe800] text-[#1d2a5a] font-semibold px-1.5 py-0.5 rounded">struktur data rapi</span>{' '}
              agar pencarian dan pengambilan keputusan berjalan cepat dan akurat.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
            <div className="bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-lg p-3">
              <p className="font-mono font-extrabold text-xl text-[#1d2a5a] tabular-nums">04</p>
              <p className="text-xs font-bold text-[#1d2a5a] mt-1">Pilar BK</p>
              <p className="text-[11px] text-[#3d4775] leading-tight">Dekomposisi s.d. Algoritma</p>
            </div>
            <div className="bg-white border-2 border-[#1d2a5a] rounded-lg p-3">
              <p className="font-mono font-extrabold text-xl text-[#006aa8] tabular-nums">02</p>
              <p className="text-xs font-bold text-[#1d2a5a] mt-1">Struktur Inti</p>
              <p className="text-[11px] text-[#3d4775] leading-tight">Tree &amp; Graph</p>
            </div>
            <div className="bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-lg p-3">
              <p className="font-mono font-extrabold text-xl text-[#d00074] tabular-nums">log₂n</p>
              <p className="text-xs font-bold text-[#1d2a5a] mt-1">Binary Search</p>
              <p className="text-[11px] text-[#3d4775] leading-tight">Maks 4 cek (11 data)</p>
            </div>
          </div>
        </div>

        {/* Section Filter Buttons */}
        <div className="flex flex-wrap gap-1.5 pt-2" role="tablist" aria-label="Bagian Modul Visual Bab 1">
          {(
            [
              ['all', 'Semua Bagian'],
              ['peta', '01. Peta Konsep'],
              ['pilar', '02. 4 Pilar & Aturan Tree'],
              ['struktur', '03. Tree vs Graph'],
              ['binary', '04. Binary Search'],
              ['decision', '05. Pohon Keputusan'],
              ['glosarium', '06. Glosarium & Cek Diri'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-[#1d2a5a] text-white border-[#1d2a5a]'
                  : 'bg-white text-[#1d2a5a] border-[#1d2a5a]/40 hover:bg-[#ffe800]/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* BODY CONTENT */}
      <div className="p-5 sm:p-6 space-y-8 bg-[#fcfaf4]">
        {/* 01. ADVANCE ORGANIZER */}
        {showSection('peta') && (
          <div className="space-y-4">
            <div className="border-b-2 border-[#1d2a5a]/20 pb-2">
              <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">01 · Advance Organizer · Peta Konsep Bab I</p>
              <h4 className="text-lg font-extrabold text-[#1d2a5a] mt-0.5">Peta Konsep Berpikir Komputasional</h4>
              <p className="text-xs text-[#3d4775] mt-1">
                Klik simpul mana saja pada peta konsep untuk melihat keterkaitan materi dan melompat ke simulasinya.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-[#efe8d8] border border-[#1d2a5a]/40 rounded-lg p-3.5 text-xs text-[#1d2a5a]">
                <p className="font-mono font-bold text-[#006aa8] uppercase mb-1">Analogi 01 · Rak Dapur</p>
                <p>
                  Piring yang sering dipakai disusun berjajar menyamping agar mudah diambil. Cara menyimpan sesuai aturan inilah inti{' '}
                  <button
                    type="button"
                    onClick={() => focusGlossaryTerm('struktur-data')}
                    className="font-bold text-[#006aa8] underline decoration-dashed cursor-pointer"
                  >
                    struktur data
                  </button>
                  .
                </p>
              </div>
              <div className="bg-[#efe8d8] border border-[#1d2a5a]/40 rounded-lg p-3.5 text-xs text-[#1d2a5a]">
                <p className="font-mono font-bold text-[#006aa8] uppercase mb-1">Analogi 02 · Perpustakaan Raka</p>
                <p>
                  Ribuan buku yang tercampur sulit dicari. Ketika dikelompokkan berdasarkan jenis dan kode urutnya, pencarian menjadi jauh lebih cepat.
                </p>
              </div>
            </div>

            <div className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-4">
              <div className="overflow-x-auto">
                <svg viewBox="0 0 820 315" className="w-full min-w-[540px] h-auto block" role="img" aria-label="Peta Konsep Interaktif Bab Berpikir Komputasional">
                  {/* Connectors */}
                  <line x1="410" y1="68" x2="120" y2="140" stroke="#1d2a5a" strokeWidth="2.4" />
                  <line x1="410" y1="68" x2="320" y2="140" stroke="#1d2a5a" strokeWidth="2.4" />
                  <line x1="410" y1="68" x2="520" y2="140" stroke="#1d2a5a" strokeWidth="2.4" />
                  <line x1="410" y1="68" x2="710" y2="140" stroke="#1d2a5a" strokeWidth="2.4" />

                  <line x1="120" y1="190" x2="120" y2="238" stroke="#006aa8" strokeWidth="2" strokeDasharray="5 4" />
                  <line x1="320" y1="190" x2="270" y2="238" stroke="#006aa8" strokeWidth="2" />
                  <line x1="320" y1="190" x2="372" y2="238" stroke="#d00074" strokeWidth="2" />
                  <line x1="520" y1="190" x2="475" y2="238" stroke="#006aa8" strokeWidth="2" />
                  <line x1="520" y1="190" x2="575" y2="238" stroke="#d00074" strokeWidth="2" />
                  <line x1="710" y1="190" x2="710" y2="238" stroke="#136f45" strokeWidth="2" />

                  {/* Root Node */}
                  <g onClick={() => setSelectedConcept('bk')} className="cursor-pointer">
                    <rect
                      x="275"
                      y="16"
                      width="270"
                      height="52"
                      rx="8"
                      fill={selectedConcept === 'bk' ? '#ffe800' : '#fff8b3'}
                      stroke="#1d2a5a"
                      strokeWidth={selectedConcept === 'bk' ? 3 : 2}
                    />
                    <text x="410" y="39" textAnchor="middle" fontWeight="800" fontSize="13.5" fill="#1d2a5a">
                      BERPIKIR KOMPUTASIONAL
                    </text>
                    <text x="410" y="56" textAnchor="middle" fontFamily="monospace" fontSize="10" fill="#3d4775">
                      AKAR MATERI BAB I
                    </text>
                  </g>

                  {/* Level 1 */}
                  {(
                    [
                      { key: 'pilar', x: 25, w: 190, cx: 120, title: '4 PILAR UTAMA BK', sub: 'PROSES PENALARAN', color: '#006aa8' },
                      { key: 'struktur', x: 235, w: 170, cx: 320, title: 'STRUKTUR DATA', sub: 'ATURAN SIMPAN', color: '#006aa8' },
                      { key: 'pencarian', x: 430, w: 180, cx: 520, title: 'PENCARIAN DATA', sub: 'ALGORITMA CARI', color: '#d00074' },
                      { key: 'visual', x: 625, w: 170, cx: 710, title: 'VISUALISASI DATA', sub: 'ANALISIS & GRAFIK', color: '#136f45' },
                    ] as const
                  ).map((n) => (
                    <g key={n.key} onClick={() => setSelectedConcept(n.key)} className="cursor-pointer">
                      <rect
                        x={n.x}
                        y="140"
                        width={n.w}
                        height="50"
                        rx="6"
                        fill={selectedConcept === n.key ? '#ffe800' : '#ffffff'}
                        stroke="#1d2a5a"
                        strokeWidth={selectedConcept === n.key ? 3 : 2}
                      />
                      <text x={n.cx} y="163" textAnchor="middle" fontWeight="800" fontSize="12.5" fill="#1d2a5a">
                        {n.title}
                      </text>
                      <text x={n.cx} y="179" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill={n.color}>
                        {n.sub}
                      </text>
                    </g>
                  ))}

                  {/* Level 2 */}
                  <g onClick={() => setSelectedConcept('pilar')} className="cursor-pointer">
                    <rect x="25" y="238" width="190" height="54" rx="6" fill="#fff8b3" stroke="#1d2a5a" strokeWidth="2" />
                    <text x="120" y="261" textAnchor="middle" fontWeight="700" fontSize="11" fill="#1d2a5a">
                      Dekomposisi · Pola
                    </text>
                    <text x="120" y="278" textAnchor="middle" fontWeight="700" fontSize="11" fill="#1d2a5a">
                      Abstraksi · Algoritma
                    </text>
                  </g>

                  <g onClick={() => setSelectedConcept('tree')} className="cursor-pointer">
                    <rect
                      x="225"
                      y="238"
                      width="90"
                      height="54"
                      rx="6"
                      fill={selectedConcept === 'tree' ? '#ffe800' : '#e4f2fc'}
                      stroke="#1d2a5a"
                      strokeWidth={selectedConcept === 'tree' ? 3 : 2}
                    />
                    <text x="270" y="262" textAnchor="middle" fontWeight="800" fontSize="12" fill="#1d2a5a">
                      TREE
                    </text>
                    <text x="270" y="278" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#006aa8">
                      Hierarkis
                    </text>
                  </g>

                  <g onClick={() => setSelectedConcept('graph')} className="cursor-pointer">
                    <rect
                      x="325"
                      y="238"
                      width="92"
                      height="54"
                      rx="6"
                      fill={selectedConcept === 'graph' ? '#ffe800' : '#fce6f2'}
                      stroke="#1d2a5a"
                      strokeWidth={selectedConcept === 'graph' ? 3 : 2}
                    />
                    <text x="371" y="262" textAnchor="middle" fontWeight="800" fontSize="12" fill="#1d2a5a">
                      GRAPH
                    </text>
                    <text x="371" y="278" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#d00074">
                      Jaringan
                    </text>
                  </g>

                  <g onClick={() => setSelectedConcept('binary')} className="cursor-pointer">
                    <rect
                      x="430"
                      y="238"
                      width="94"
                      height="54"
                      rx="6"
                      fill={selectedConcept === 'binary' ? '#ffe800' : '#e4f2fc'}
                      stroke="#1d2a5a"
                      strokeWidth={selectedConcept === 'binary' ? 3 : 2}
                    />
                    <text x="477" y="262" textAnchor="middle" fontWeight="800" fontSize="11.5" fill="#1d2a5a">
                      BINARY
                    </text>
                    <text x="477" y="278" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#006aa8">
                      Data Urut
                    </text>
                  </g>

                  <g onClick={() => setSelectedConcept('linear')} className="cursor-pointer">
                    <rect
                      x="534"
                      y="238"
                      width="94"
                      height="54"
                      rx="6"
                      fill={selectedConcept === 'linear' ? '#ffe800' : '#fce6f2'}
                      stroke="#1d2a5a"
                      strokeWidth={selectedConcept === 'linear' ? 3 : 2}
                    />
                    <text x="581" y="262" textAnchor="middle" fontWeight="800" fontSize="11.5" fill="#1d2a5a">
                      LINEAR
                    </text>
                    <text x="581" y="278" textAnchor="middle" fontFamily="monospace" fontSize="9.5" fill="#d00074">
                      Urut / Acak
                    </text>
                  </g>

                  <g onClick={() => setSelectedConcept('visual')} className="cursor-pointer">
                    <rect x="640" y="238" width="145" height="54" rx="6" fill="#dcf5e8" stroke="#1d2a5a" strokeWidth="2" />
                    <text x="712" y="261" textAnchor="middle" fontWeight="700" fontSize="11" fill="#1d2a5a">
                      Batang · Garis
                    </text>
                    <text x="712" y="278" textAnchor="middle" fontWeight="700" fontSize="11" fill="#136f45">
                      Lingkaran · Pencar
                    </text>
                  </g>
                </svg>
              </div>

              <div className="bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h5 className="text-sm font-extrabold text-[#1d2a5a]">{CONCEPT_NODES[selectedConcept].title}</h5>
                  <p className="text-xs text-[#1d2a5a]/90 leading-relaxed">{CONCEPT_NODES[selectedConcept].desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(CONCEPT_NODES[selectedConcept].targetTab)}
                  className="px-3.5 py-2 bg-[#ff52b4] hover:bg-[#e13c9b] text-[#1d2a5a] font-mono text-xs font-bold uppercase rounded-lg border-2 border-[#1d2a5a] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>{CONCEPT_NODES[selectedConcept].btnLabel}</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 02. 4 PILAR BK & SIMULASI ATURAN GAMBAR 1.11 */}
        {showSection('pilar') && (
          <div className="space-y-4">
            <div className="border-b-2 border-[#1d2a5a]/20 pb-2">
              <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">02 · Fondasi Berpikir Komputasional</p>
              <h4 className="text-lg font-extrabold text-[#1d2a5a] mt-0.5">4 Pilar Berpikir Komputasional &amp; Simulasi Aturan Tree</h4>
              <p className="text-xs text-[#3d4775] mt-1">
                Sebelum memodelkan masalah dengan Tree atau Graph, ubah masalah menjadi bagian terstruktur melalui keempat pilar berikut.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PILLAR_CARDS.map((p) => {
                const mode = pillarModes[p.num] || 'konsep';
                return (
                  <article key={p.num} className={`border-2 border-[#1d2a5a] rounded-xl p-4 space-y-3 ${p.accent}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-bold uppercase text-[#006aa8]">{p.code}</span>
                        <h5 className="text-base font-extrabold text-[#1d2a5a]">{p.title}</h5>
                      </div>
                      <span className="font-mono font-black text-2xl text-[#006aa8] tabular-nums">0{p.num}</span>
                    </div>
                    <p className="text-xs text-[#1d2a5a] leading-relaxed min-h-[54px]">
                      {mode === 'konsep' ? p.konsep : p.contoh}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex gap-1.5">
                        {(['konsep', 'contoh'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPillarModes((prev) => ({ ...prev, [p.num]: m }))}
                            className={`px-2.5 py-1 text-[11px] font-mono font-bold uppercase rounded border border-[#1d2a5a] cursor-pointer ${
                              mode === m ? 'bg-[#1d2a5a] text-white' : 'bg-white text-[#1d2a5a]'
                            }`}
                          >
                            {m === 'konsep' ? 'Konsep Inti' : 'Contoh Kelas IX'}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => focusGlossaryTerm(p.glossId)}
                        className="text-[11px] font-semibold text-[#d00074] underline decoration-dashed cursor-pointer"
                      >
                        Lihat di Glosarium
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Aktivitas Gambar 1.11 */}
            <article className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase text-[#d00074]">
                  Aktivitas Buku Teks (IK-BK-AD-A02-I) · Gambar 1.11
                </p>
                <h5 className="text-base font-extrabold text-[#1d2a5a] mt-0.5">
                  Simulasi Penelusuran Aturan Tree: “Boleh Main atau Tidak?”
                </h5>
                <p className="text-xs text-[#3d4775] mt-1">
                  Ubah jawaban tiap kondisi di sebelah kiri untuk menelusuri cabang Tree hingga mencapai simpul daun (<em>Leaf</em>).
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                <div className="lg:col-span-6 space-y-2.5">
                  {(
                    [
                      ['pr', '1. PR Sekolah Sudah Selesai?'],
                      ['chore', '2. Tugas Rumah Sudah Beres?'],
                      ['weather', '3. Cuaca Cerah (Tidak Hujan)?'],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 bg-[#fcfaf4] border border-[#1d2a5a]/40 rounded-lg px-3.5 py-2.5"
                    >
                      <span className="text-xs font-semibold text-[#1d2a5a]">{label}</span>
                      <div className="inline-flex border-2 border-[#1d2a5a] rounded overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() => setRuleCond((prev) => ({ ...prev, [key]: true }))}
                          className={`px-3 py-1.5 text-xs font-mono font-bold uppercase cursor-pointer ${
                            ruleCond[key] ? 'bg-[#006aa8] text-white' : 'bg-white text-[#1d2a5a]'
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setRuleCond((prev) => ({ ...prev, [key]: false }))}
                          className={`px-3 py-1.5 text-xs font-mono font-bold uppercase border-l-2 border-[#1d2a5a] cursor-pointer ${
                            !ruleCond[key] ? 'bg-[#ffe800] text-[#1d2a5a]' : 'bg-white text-[#1d2a5a]'
                          }`}
                        >
                          Tidak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-6 bg-[#fcfaf4] border-2 border-[#1d2a5a] rounded-xl p-4 space-y-3">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#3d4775]">Hasil Penelusuran Daun (Leaf)</p>
                  <div
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border-2 border-[#1d2a5a] font-extrabold text-sm ${
                      ruleOutcome.allowed ? 'bg-[#136f45] text-white' : 'bg-[#ff52b4] text-[#1d2a5a]'
                    }`}
                  >
                    {ruleOutcome.allowed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span>{ruleOutcome.allowed ? 'BOLEH MAIN' : 'TIDAK BOLEH MAIN'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                    {ruleOutcome.steps.map((step, i) => (
                      <React.Fragment key={step}>
                        <span className="bg-white border border-[#1d2a5a] px-2 py-0.5 rounded text-[#1d2a5a] font-semibold">
                          {step}
                        </span>
                        {i < ruleOutcome.steps.length - 1 && <span className="text-[#1d2a5a] font-bold">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                  <p className="text-xs text-[#3d4775] leading-relaxed">{ruleOutcome.explanation}</p>
                </div>
              </div>
            </article>
          </div>
        )}

        {/* 03. TREE VS GRAPH */}
        {showSection('struktur') && (
          <div className="space-y-4">
            <div className="border-b-2 border-[#1d2a5a]/20 pb-2">
              <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">03 · Komparasi Struktur Data · Hierarki vs Jaringan</p>
              <h4 className="text-lg font-extrabold text-[#1d2a5a] mt-0.5">Tree vs Graph: Perbandingan Visual</h4>
              <p className="text-xs text-[#3d4775] mt-1">
                Klik simpul pada kedua diagram (Gambar 1.5 &amp; 1.12 buku teks) untuk memeriksa peran simpul dan arah hubungannya.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* TREE CARD */}
              <article className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase text-[#006aa8]">Struktur 01 · Pohon Terbalik</p>
                    <h5 className="text-base font-extrabold text-[#1d2a5a] flex items-center gap-1.5">
                      <GitBranch className="w-4 h-4 text-[#006aa8]" />
                      <span>Tree (Pohon)</span>
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => focusGlossaryTerm('tree')}
                    className="text-[11px] font-semibold text-[#006aa8] underline decoration-dashed cursor-pointer"
                  >
                    Definisi
                  </button>
                </div>

                <div className="bg-[#fcfaf4] border border-[#1d2a5a]/40 rounded-lg p-2">
                  <svg viewBox="0 0 360 235" className="w-full h-auto" role="img" aria-label="Diagram Interaktif Tree simpul A sampai F">
                    <line x1="180" y1="38" x2="80" y2="115" stroke="#1d2a5a" strokeWidth="2.4" />
                    <line x1="180" y1="38" x2="180" y2="115" stroke="#1d2a5a" strokeWidth="2.4" />
                    <line x1="180" y1="38" x2="280" y2="115" stroke="#1d2a5a" strokeWidth="2.4" />
                    <line x1="80" y1="115" x2="45" y2="195" stroke="#1d2a5a" strokeWidth="2.4" />
                    <line x1="80" y1="115" x2="115" y2="195" stroke="#1d2a5a" strokeWidth="2.4" />

                    <text x="232" y="42" fontFamily="monospace" fontWeight="700" fontSize="10" fill="#006aa8">
                      ROOT (AKAR)
                    </text>
                    <text x="152" y="200" fontFamily="monospace" fontWeight="700" fontSize="10" fill="#136f45">
                      LEAF (DAUN)
                    </text>

                    {(
                      [
                        { id: 'A', cx: 180, cy: 38, r: 21, fill: '#ffe800' },
                        { id: 'B', cx: 80, cy: 115, r: 21, fill: '#e4f2fc' },
                        { id: 'C', cx: 180, cy: 115, r: 21, fill: '#dcf5e8' },
                        { id: 'D', cx: 280, cy: 115, r: 21, fill: '#dcf5e8' },
                        { id: 'E', cx: 45, cy: 195, r: 20, fill: '#dcf5e8' },
                        { id: 'F', cx: 115, cy: 195, r: 20, fill: '#dcf5e8' },
                      ] as const
                    ).map((node) => (
                      <g key={node.id} onClick={() => setSelectedTreeNode(node.id)} className="cursor-pointer">
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={node.r}
                          fill={node.fill}
                          stroke={selectedTreeNode === node.id ? '#d00074' : '#1d2a5a'}
                          strokeWidth={selectedTreeNode === node.id ? 4 : 2.5}
                        />
                        <text x={node.cx} y={node.cy + 5} textAnchor="middle" fontWeight="900" fontSize="14" fill="#1d2a5a">
                          {node.id}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="bg-[#efe8d8] border border-[#1d2a5a] rounded-lg p-3 text-xs space-y-1">
                  <p className="font-mono font-bold uppercase text-[#006aa8]">{TREE_NODE_INFO[selectedTreeNode].label}</p>
                  <p className="text-[#1d2a5a]">{TREE_NODE_INFO[selectedTreeNode].detail}</p>
                </div>

                <ul className="text-xs text-[#3d4775] list-disc list-inside space-y-1">
                  <li>
                    <strong className="text-[#1d2a5a]">Hubungan:</strong> Bertingkat / hierarkis (induk–anak).
                  </li>
                  <li>
                    <strong className="text-[#1d2a5a]">Siklus:</strong> Tidak boleh ada jalur memutar.
                  </li>
                  <li>
                    <strong className="text-[#1d2a5a]">Contoh:</strong> Struktur folder komputer, silsilah keluarga.
                  </li>
                </ul>
              </article>

              {/* GRAPH CARD */}
              <article className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase text-[#d00074]">Struktur 02 · Jaringan Bebas</p>
                    <h5 className="text-base font-extrabold text-[#1d2a5a] flex items-center gap-1.5">
                      <Network className="w-4 h-4 text-[#d00074]" />
                      <span>Graph (Graf)</span>
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => focusGlossaryTerm('graph')}
                    className="text-[11px] font-semibold text-[#d00074] underline decoration-dashed cursor-pointer"
                  >
                    Definisi
                  </button>
                </div>

                <div className="bg-[#fcfaf4] border border-[#1d2a5a]/40 rounded-lg p-2">
                  <svg viewBox="0 0 360 235" className="w-full h-auto" role="img" aria-label="Diagram Interaktif Graph jaringan Bima Hasan Ayu Rani Dito">
                    <defs>
                      <marker id="lab-arrow-navy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d2a5a" />
                      </marker>
                      <marker id="lab-arrow-mag" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#d00074" />
                      </marker>
                    </defs>

                    <line x1="88" y1="64" x2="195" y2="52" stroke="#1d2a5a" strokeWidth="2.2" markerEnd="url(#lab-arrow-navy)" />
                    <line x1="228" y1="72" x2="274" y2="142" stroke="#d00074" strokeWidth="2.5" markerStart="url(#lab-arrow-mag)" markerEnd="url(#lab-arrow-mag)" />
                    <line x1="168" y1="190" x2="264" y2="170" stroke="#1d2a5a" strokeWidth="2.2" markerEnd="url(#lab-arrow-navy)" />
                    <line x1="76" y1="88" x2="128" y2="172" stroke="#1d2a5a" strokeWidth="2.2" markerEnd="url(#lab-arrow-navy)" />
                    <line x1="274" y1="48" x2="94" y2="56" stroke="#1d2a5a" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#lab-arrow-navy)" />
                    <line x1="154" y1="172" x2="205" y2="74" stroke="#1d2a5a" strokeWidth="2" markerEnd="url(#lab-arrow-navy)" />

                    {(
                      [
                        { id: 'Bima', cx: 65, cy: 66, r: 24, fill: '#ffe800' },
                        { id: 'Hasan', cx: 218, cy: 50, r: 24, fill: '#fce6f2' },
                        { id: 'Ayu', cx: 290, cy: 162, r: 24, fill: '#fce6f2' },
                        { id: 'Rani', cx: 142, cy: 192, r: 24, fill: '#e4f2fc' },
                        { id: 'Dito', cx: 300, cy: 46, r: 22, fill: '#ffffff' },
                      ] as const
                    ).map((node) => (
                      <g key={node.id} onClick={() => setSelectedGraphNode(node.id)} className="cursor-pointer">
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={node.r}
                          fill={node.fill}
                          stroke={selectedGraphNode === node.id ? '#006aa8' : '#1d2a5a'}
                          strokeWidth={selectedGraphNode === node.id ? 4 : 2.5}
                        />
                        <text x={node.cx} y={node.cy + 4} textAnchor="middle" fontWeight="800" fontSize="11.5" fill="#1d2a5a">
                          {node.id}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="bg-[#efe8d8] border border-[#1d2a5a] rounded-lg p-3 text-xs space-y-1">
                  <p className="font-mono font-bold uppercase text-[#d00074]">{GRAPH_NODE_INFO[selectedGraphNode].label}</p>
                  <p className="text-[#1d2a5a]">{GRAPH_NODE_INFO[selectedGraphNode].detail}</p>
                </div>

                <ul className="text-xs text-[#3d4775] list-disc list-inside space-y-1">
                  <li>
                    <strong className="text-[#1d2a5a]">Hubungan:</strong> Bebas antar simpul, tidak ada aturan induk tunggal.
                  </li>
                  <li>
                    <strong className="text-[#1d2a5a]">Siklus:</strong> Boleh memutar (misal rute truk sampah kembali ke titik awal).
                  </li>
                  <li>
                    <strong className="text-[#1d2a5a]">Contoh:</strong> Media sosial, jalur transportasi kota, rute pengangkutan sampah.
                  </li>
                </ul>
              </article>
            </div>

            <div className="bg-white border-2 border-[#1d2a5a] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#fff8b3] border-b-2 border-[#1d2a5a] text-[#1d2a5a] font-mono uppercase">
                    <th className="py-2.5 px-3">Aspek Pembanding</th>
                    <th className="py-2.5 px-3">Struktur Data Tree</th>
                    <th className="py-2.5 px-3">Struktur Data Graph</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[#1d2a5a]">
                  <tr>
                    <td className="py-2.5 px-3 font-bold">Bentuk Hubungan</td>
                    <td className="py-2.5 px-3">Hierarkis (bertingkat dari Root ke Leaf)</td>
                    <td className="py-2.5 px-3">Jaringan bebas (setara / tanpa tingkat wajib)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold">Jumlah Induk (Parent)</td>
                    <td className="py-2.5 px-3">Tepat 1 Parent per simpul (kecuali Root = 0)</td>
                    <td className="py-2.5 px-3">Tidak ada batasan Parent–Child</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold">Siklus (Cycle)</td>
                    <td className="py-2.5 px-3">Tidak pernah membentuk lingkaran/siklus</td>
                    <td className="py-2.5 px-3">Dapat membentuk jalur melingkar/siklus</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold">Arah Jalur (Edge)</td>
                    <td className="py-2.5 px-3">Satu arah turun dari akar ke daun</td>
                    <td className="py-2.5 px-3">Bisa satu arah (directed) atau dua arah (undirected)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold">Contoh Buku Teks</td>
                    <td className="py-2.5 px-3">Folder komputer, silsilah, aturan jadwal bermain</td>
                    <td className="py-2.5 px-3">Jaringan pertemanan medsos, rute truk sampah</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 04. BINARY SEARCH SIMULATOR */}
        {showSection('binary') && (
          <div className="space-y-4">
            <div className="border-b-2 border-[#1d2a5a]/20 pb-2">
              <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">04 · Prosedural Interaktif · Algoritma Pencarian Data</p>
              <h4 className="text-lg font-extrabold text-[#1d2a5a] mt-0.5">Step-by-Step Binary Search vs Linear Search</h4>
              <p className="text-xs text-[#3d4775] mt-1">
                Saat daftar data sudah <strong className="text-[#1d2a5a]">terurut</strong>, Binary Search memangkas separuh area pencarian pada tiap langkah.
              </p>
            </div>

            {/* 4 procedural step cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  [1, 'Pastikan Terurut', 'Data wajib tersusun urut (kecil ke besar) agar pemangkasan separuh berlaku.'],
                  [2, 'Ambil Titik Tengah', 'Hitung Mid = floor((Low + High) / 2) dan periksa nilainya.'],
                  [3, 'Pangkas Separuh', 'Target lebih kecil → buang kanan; lebih besar → buang kiri.'],
                  [4, 'Temukan / Selesai', 'Ulangi sampai cocok atau Low > High (tidak ditemukan).'],
                ] as const
              ).map(([num, title, desc]) => (
                <div
                  key={num}
                  className={`border-2 border-[#1d2a5a] rounded-lg p-3 transition-colors ${
                    activeProcStep === num ? 'bg-[#ffe800]' : 'bg-white'
                  }`}
                >
                  <p className="font-mono text-[11px] font-bold text-[#006aa8]">LANGKAH 0{num}</p>
                  <p className="text-xs font-extrabold text-[#1d2a5a] mt-0.5">{title}</p>
                  <p className="text-[11px] text-[#3d4775] mt-1 leading-snug">{desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-4">
              {/* Target Controls */}
              <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-slate-200">
                <div className="space-y-1.5">
                  <label htmlFor="inf9-bs-target" className="block font-mono text-xs font-bold uppercase text-[#1d2a5a]">
                    Target Kode Rak / Data
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="inf9-bs-target"
                      type="number"
                      min={1}
                      max={99}
                      value={bsTargetInput}
                      onChange={(e) => {
                        setBsTargetInput(e.target.value);
                        const parsed = parseInt(e.target.value, 10);
                        if (!Number.isNaN(parsed)) handleSetBinaryTarget(parsed);
                      }}
                      className="w-24 px-3 py-1.5 border-2 border-[#1d2a5a] rounded-lg font-mono font-bold text-sm text-[#1d2a5a] tabular-nums"
                    />
                    {[
                      { val: 18, label: 'Cari 18' },
                      { val: 39, label: 'Cari 39' },
                      { val: 64, label: 'Cari 64' },
                      { val: 50, label: 'Cari 50 (Tidak Ada)' },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => handleSetBinaryTarget(preset.val)}
                        className={`px-2.5 py-1.5 text-xs font-mono font-bold rounded border border-[#1d2a5a] cursor-pointer ${
                          bsTarget === preset.val ? 'bg-[#1d2a5a] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={bsStepIndex === 0}
                    onClick={() => {
                      setBsAutoPlaying(false);
                      setBsStepIndex((p) => Math.max(0, p - 1));
                    }}
                    className="px-3 py-2 text-xs font-mono font-bold uppercase border-2 border-[#1d2a5a] rounded-lg bg-white text-[#1d2a5a] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Mundur</span>
                  </button>
                  <button
                    type="button"
                    disabled={bsStepIndex >= bsTraceSteps.length - 1}
                    onClick={() => {
                      setBsAutoPlaying(false);
                      setBsStepIndex((p) => Math.min(bsTraceSteps.length - 1, p + 1));
                    }}
                    className="px-3 py-2 text-xs font-mono font-bold uppercase border-2 border-[#1d2a5a] rounded-lg bg-[#ff52b4] text-[#1d2a5a] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Langkah Berikutnya</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!bsAutoPlaying && bsStepIndex >= bsTraceSteps.length - 1) setBsStepIndex(0);
                      setBsAutoPlaying((p) => !p);
                    }}
                    className="px-3 py-2 text-xs font-mono font-bold uppercase border-2 border-[#1d2a5a] rounded-lg bg-[#ffe800] text-[#1d2a5a] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {bsAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{bsAutoPlaying ? 'Jeda' : 'Putar Otomatis'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBsAutoPlaying(false);
                      setBsStepIndex(0);
                    }}
                    className="px-3 py-2 text-xs font-mono font-bold uppercase border-2 border-[#1d2a5a] rounded-lg bg-white text-[#1d2a5a] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Ulangi</span>
                  </button>
                </div>
              </div>

              {/* 11-Element Array Track */}
              <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5 py-2">
                {BS_DATA.map((val, idx) => {
                  const inRange = idx >= currentBs.low && idx <= currentBs.high;
                  const isMid = idx === currentBs.mid;
                  const isFound = isMid && currentBs.found;
                  const isElim = !inRange && !isFound;
                  return (
                    <div key={val} className={`text-center space-y-1 transition-opacity ${isElim ? 'opacity-35' : ''}`}>
                      <div className="min-h-[20px] flex justify-center items-center gap-0.5 font-mono text-[10px] font-bold">
                        {idx === currentBs.low && !currentBs.done && (
                          <span className="px-1 bg-[#ffe800] border border-[#1d2a5a] rounded text-[#1d2a5a]">L</span>
                        )}
                        {isMid && (
                          <span className="px-1 bg-[#ff52b4] border border-[#1d2a5a] rounded text-[#1d2a5a]">MID</span>
                        )}
                        {idx === currentBs.high && !currentBs.done && (
                          <span className="px-1 bg-[#ffe800] border border-[#1d2a5a] rounded text-[#1d2a5a]">H</span>
                        )}
                      </div>
                      <div
                        className={`py-2 px-1 border-2 border-[#1d2a5a] rounded-lg font-extrabold text-sm tabular-nums ${
                          isFound
                            ? 'bg-[#136f45] text-white'
                            : isMid
                              ? 'bg-[#ffe800] text-[#1d2a5a]'
                              : inRange
                                ? 'bg-[#e4f2fc] text-[#1d2a5a]'
                                : 'bg-slate-200 text-slate-600 line-through'
                        }`}
                      >
                        {val}
                      </div>
                      <div className="font-mono text-[10px] text-[#3d4775] tabular-nums">[{idx}]</div>
                    </div>
                  );
                })}
              </div>

              {/* Narration & Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 bg-[#fcfaf4] border-2 border-[#1d2a5a] rounded-lg p-3.5 space-y-2">
                  <span className="inline-block px-2.5 py-0.5 bg-[#1d2a5a] text-white font-mono text-[11px] font-bold rounded">
                    LANGKAH {bsStepIndex + 1} DARI {bsTraceSteps.length}
                  </span>
                  <p className="text-xs font-semibold text-[#1d2a5a] leading-relaxed">{currentBs.narration}</p>
                </div>

                <div className="lg:col-span-5 bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-lg p-3.5 space-y-2.5">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#1d2a5a]">Perbandingan Jumlah Cek Data</p>
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-xs font-bold text-[#1d2a5a]">
                      <span>Binary Search</span>
                      <span className="tabular-nums">{currentBs.stepNum} cek</span>
                    </div>
                    <div className="h-3 bg-white border border-[#1d2a5a] rounded overflow-hidden">
                      <div
                        className="h-full bg-[#006aa8] transition-all"
                        style={{ width: `${Math.min(100, Math.round((currentBs.stepNum / BS_DATA.length) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono text-xs font-bold text-[#1d2a5a]">
                      <span>Linear Search (Pembanding)</span>
                      <span className="tabular-nums">{linearChecks} cek</span>
                    </div>
                    <div className="h-3 bg-white border border-[#1d2a5a] rounded overflow-hidden">
                      <div
                        className="h-full bg-[#d00074] transition-all"
                        style={{ width: `${Math.min(100, Math.round((linearChecks / BS_DATA.length) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 05. DECISION TREE KRITERIA PENCARIAN */}
        {showSection('decision') && (
          <div className="space-y-4">
            <div className="border-b-2 border-[#1d2a5a]/20 pb-2">
              <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">05 · Pohon Keputusan · Kriteria Pemilihan Strategi Data</p>
              <h4 className="text-lg font-extrabold text-[#1d2a5a] mt-0.5">Decision Tree Kriteria Pencarian Data</h4>
              <p className="text-xs text-[#3d4775] mt-1">
                Pilih skenario nyata atau ubah jawaban cabang untuk mengetahui apakah kasus lebih cocok diselesaikan dengan Binary Search, Linear Search, Tree, atau Graph.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['kamus', 'Skenario 1: Kamus 10.000 Kata (Urut)'],
                  ['absen', 'Skenario 2: Daftar Nilai Acak (1x Cari)'],
                  ['folder', 'Skenario 3: Cari Berkas di Folder'],
                  ['rute', 'Skenario 4: Rute Truk Sampah'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyScenario(key)}
                  className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                    dtScenario === key ? 'bg-[#1d2a5a] text-white' : 'bg-white text-[#1d2a5a]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 space-y-3">
                <div className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-2.5">
                  <p className="font-mono text-[11px] font-bold uppercase text-[#d00074]">Pertanyaan 01 · Bentuk Struktur Data</p>
                  <p className="text-xs font-bold text-[#1d2a5a]">Bagaimana data kasusmu tersimpan atau saling terhubung?</p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['list', 'Daftar / Tabel Linier'],
                        ['tree', 'Hierarki / Aturan Bertingkat'],
                        ['graph', 'Jaringan / Rute Terhubung'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setDtScenario('');
                          setDtShape(val);
                        }}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                          dtShape === val ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {dtShape === 'list' && (
                  <>
                    <div className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-2.5">
                      <p className="font-mono text-[11px] font-bold uppercase text-[#d00074]">Pertanyaan 02 · Kondisi Urutan Daftar</p>
                      <p className="text-xs font-bold text-[#1d2a5a]">Apakah daftar data tersebut sudah terurut (alfabet / angka)?</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDtScenario('');
                            setDtSorted(true);
                          }}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                            dtSorted ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                          }`}
                        >
                          Ya, Sudah Terurut
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDtScenario('');
                            setDtSorted(false);
                          }}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                            !dtSorted ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                          }`}
                        >
                          Belum (Acak)
                        </button>
                      </div>
                    </div>

                    <div className="bg-white border-2 border-[#1d2a5a] rounded-xl p-4 space-y-2.5">
                      <p className="font-mono text-[11px] font-bold uppercase text-[#d00074]">Pertanyaan 03 · Skala &amp; Frekuensi Pencarian</p>
                      <p className="text-xs font-bold text-[#1d2a5a]">Apakah datanya besar atau akan sering dicari berulang kali?</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDtScenario('');
                            setDtFrequent(true);
                          }}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                            dtFrequent ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                          }`}
                        >
                          Ya, Besar / Berulang
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDtScenario('');
                            setDtFrequent(false);
                          }}
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                            !dtFrequent ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                          }`}
                        >
                          Tidak, Kecil / Sekali Saja
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-3">
                <span className="inline-block px-2.5 py-0.5 bg-[#1d2a5a] text-white font-mono text-[11px] font-bold uppercase rounded">
                  Rekomendasi Keputusan
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  {dtOutcome.trail.map((step, i) => (
                    <React.Fragment key={step}>
                      <span className="bg-white border border-[#1d2a5a] px-2 py-0.5 rounded text-[#1d2a5a] font-semibold">
                        {step}
                      </span>
                      {i < dtOutcome.trail.length - 1 && <span className="font-bold text-[#1d2a5a]">→</span>}
                    </React.Fragment>
                  ))}
                </div>
                <h5 className="text-lg font-black text-[#006aa8] leading-snug">{dtOutcome.title}</h5>
                <p className="text-xs text-[#1d2a5a] leading-relaxed">{dtOutcome.why}</p>
                <div className="bg-white border border-[#1d2a5a] rounded-lg p-3 text-xs">
                  <p className="font-mono font-bold uppercase text-[#1d2a5a] text-[11px]">Contoh Penerapan:</p>
                  <p className="text-[#3d4775] mt-1 leading-relaxed">{dtOutcome.example}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 06. GLOSARIUM & CEK KESIAPAN */}
        {showSection('glosarium') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Mini Glosarium */}
            <div className="lg:col-span-7 bg-white border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase text-[#006aa8]">Mini Glosarium Bab I</p>
                  <h4 className="text-base font-extrabold text-[#1d2a5a]">15 Istilah Kunci Berpikir Komputasional</h4>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={glossaryQuery}
                    onChange={(e) => setGlossaryQuery(e.target.value)}
                    placeholder="Cari istilah..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[#1d2a5a]/50 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['semua', 'Semua'],
                    ['pilar', '4 Pilar'],
                    ['struktur', 'Struktur'],
                    ['cari', 'Pencarian'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setGlossaryCat(cat);
                      setHighlightedGlossId(null);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-mono font-bold uppercase rounded border border-[#1d2a5a] cursor-pointer ${
                      glossaryCat === cat ? 'bg-[#1d2a5a] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {filteredGlossary.map((g) => (
                  <div
                    key={g.id}
                    className={`border rounded-lg p-2.5 text-xs transition-colors ${
                      highlightedGlossId === g.id
                        ? 'bg-[#fff8b3] border-2 border-[#d00074]'
                        : 'bg-[#fcfaf4] border-[#1d2a5a]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1d2a5a]">{g.term}</span>
                      <span className="font-mono text-[10px] uppercase text-[#d00074]">
                        {g.cat === 'pilar' ? '4 Pilar' : g.cat === 'struktur' ? 'Struktur' : 'Pencarian'}
                      </span>
                    </div>
                    <p className="text-[#3d4775] mt-1 leading-snug">{g.def}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Kotak Cermin Metakognitif Ringkas */}
            <div className="lg:col-span-5 bg-[#fff8b3] border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#1d2a5a]/30 pb-2">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase text-[#1d2a5a] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#d00074]" />
                    <span>Kotak Cermin Refleksi</span>
                  </p>
                  <h4 className="text-base font-extrabold text-[#1d2a5a]">Cek Kesiapan Bab I</h4>
                </div>
                <span className="font-mono text-2xl font-black text-[#1d2a5a] tabular-nums">{readinessPct}%</span>
              </div>

              <div className="space-y-2">
                {(
                  [
                    ['pillars', '4 Pilar Berpikir Komputasional'],
                    ['tree', 'Struktur Data Tree & Aturan'],
                    ['graph', 'Struktur Data Graph & Jaringan'],
                    ['search', 'Binary Search & Decision Tree'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="bg-white border border-[#1d2a5a]/50 rounded-lg p-2.5 space-y-1.5">
                    <p className="text-xs font-bold text-[#1d2a5a]">{label}</p>
                    <div className="grid grid-cols-4 gap-1">
                      {([1, 2, 3, 4] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setRatings((prev) => ({ ...prev, [key]: lvl }))}
                          className={`py-1 text-[11px] font-mono font-bold rounded border border-[#1d2a5a]/50 cursor-pointer ${
                            ratings[key] === lvl ? 'bg-[#006aa8] text-white' : 'bg-[#fcfaf4] text-[#1d2a5a]'
                          }`}
                        >
                          {lvl === 1 ? '1. Baru' : lvl === 2 ? '2. Paham' : lvl === 3 ? '3. Mahir' : '4. Siap'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="inf9-reflect-note" className="block font-mono text-[11px] font-bold uppercase text-[#1d2a5a] mb-1">
                  Intisari &amp; Ide Rancangan Tree/Graph Sendiri:
                </label>
                <textarea
                  id="inf9-reflect-note"
                  rows={2}
                  value={reflectNote}
                  onChange={(e) => setReflectNote(e.target.value)}
                  placeholder="Contoh: Pohon aturan memilah sampah atau jalur Graph antar ruang sekolah..."
                  className="w-full px-3 py-2 text-xs border border-[#1d2a5a] rounded-lg bg-white text-[#1d2a5a]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={exportReflectionTxt}
                  className="px-3 py-1.5 bg-[#006aa8] hover:bg-[#1d2a5a] text-white font-mono text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Jurnal (.txt)</span>
                </button>
                {onOpenLkpd && (
                  <button
                    type="button"
                    onClick={onOpenLkpd}
                    className="px-3 py-1.5 bg-[#1d2a5a] text-white font-mono text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Lanjut ke LKPD</span>
                  </button>
                )}
              </div>
              {downloadMsg && <p className="text-[11px] font-semibold text-[#136f45]">{downloadMsg}</p>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
