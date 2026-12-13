import React, { useMemo, useState } from 'react';
import { CheckCircle2, CopyCheck, Eye, GitBranch, Layers, Network, Ruler, Search, SlidersHorizontal, XCircle } from 'lucide-react';

interface LkpdVisualDiagramProps {
  subjectCode?: string;
  subjectName?: string;
  title: string;
  gradeLevel?: number;
  chapterNumber?: number;
  compact?: boolean;
  onPopulateObservationRows?: (rows: Array<[string, string, string, string]>) => void;
}

const INF9_BS_ARRAY = [12, 18, 24, 31, 39, 45, 52, 64, 73, 81, 90] as const;

type DomainKind =
  | 'IPA'
  | 'MTK'
  | 'BAHASA'
  | 'INF'
  | 'IPS'
  | 'PPKN'
  | 'AGAMA'
  | 'PJOK'
  | 'KARYA';

function resolveDomain(code?: string): DomainKind {
  const c = (code || '').toUpperCase();
  if (c === 'IPA') return 'IPA';
  if (c === 'MTK') return 'MTK';
  if (c === 'BIN' || c === 'BIG' || c === 'BJAWA') return 'BAHASA';
  if (c === 'INF') return 'INF';
  if (c === 'IPS') return 'IPS';
  if (c === 'PPKN') return 'PPKN';
  if (c === 'PAI' || c === 'PAKRIS' || c === 'PAKAT' || c === 'PAH' || c === 'PAB') return 'AGAMA';
  if (c === 'PJOK') return 'PJOK';
  if (c === 'SBK' || c === 'PKY') return 'KARYA';
  return 'IPA';
}

export const LkpdVisualDiagram: React.FC<LkpdVisualDiagramProps> = ({
  subjectCode,
  subjectName,
  title,
  gradeLevel,
  chapterNumber,
  compact = false,
  onPopulateObservationRows,
}) => {
  const domain = resolveDomain(subjectCode);
  const isInf9Bab1 = domain === 'INF' && gradeLevel === 9 && (chapterNumber === undefined || chapterNumber === 1);

  // Interactive parameters so every LKPD visual is inspectable and alive
  const [ipaVolume, setIpaVolume] = useState<number>(60);
  const [mtkScale, setMtkScale] = useState<number>(3);
  const [activeStage, setActiveStage] = useState<number>(0);

  // Specialized INF Grade 9 Chapter 1 LKPD Simulator State
  const [infTab, setInfTab] = useState<'rule' | 'binary' | 'compare'>('rule');
  const [rulePr, setRulePr] = useState<boolean>(true);
  const [ruleChore, setRuleChore] = useState<boolean>(true);
  const [ruleWeather, setRuleWeather] = useState<boolean>(true);
  const [bsTarget, setBsTarget] = useState<number>(64);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const infRuleResult = useMemo(() => {
    if (!rulePr) {
      return {
        allowed: false,
        path: 'Root: Cek PR -> Tidak -> Leaf: Tidak Boleh Main',
        verdict: 'TIDAK BOLEH MAIN',
      };
    }
    if (!ruleChore) {
      return {
        allowed: false,
        path: 'Root: Cek PR (Ya) -> Tugas Rumah (Tidak) -> Leaf: Tidak Boleh Main',
        verdict: 'TIDAK BOLEH MAIN',
      };
    }
    if (!ruleWeather) {
      return {
        allowed: false,
        path: 'Root: Cek PR (Ya) -> Tugas Rumah (Ya) -> Cuaca Cerah (Tidak) -> Leaf: Tidak Boleh Main',
        verdict: 'TIDAK BOLEH MAIN',
      };
    }
    return {
      allowed: true,
      path: 'Root: Cek PR (Ya) -> Tugas Rumah (Ya) -> Cuaca Cerah (Ya) -> Leaf: Boleh Main',
      verdict: 'BOLEH MAIN',
    };
  }, [rulePr, ruleChore, ruleWeather]);

  const infBsTrace = useMemo(() => {
    const visited: Array<{ mid: number; val: number; dir: string }> = [];
    let low = 0;
    let high = INF9_BS_ARRAY.length - 1;
    let found = false;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const val = INF9_BS_ARRAY[mid];
      if (val === bsTarget) {
        visited.push({ mid, val, dir: 'Cocok' });
        found = true;
        break;
      }
      if (val < bsTarget) {
        visited.push({ mid, val, dir: 'Ke Kanan' });
        low = mid + 1;
      } else {
        visited.push({ mid, val, dir: 'Ke Kiri' });
        high = mid - 1;
      }
    }
    const idx = INF9_BS_ARRAY.indexOf(bsTarget as (typeof INF9_BS_ARRAY)[number]);
    const linearChecks = idx >= 0 ? idx + 1 : INF9_BS_ARRAY.length;
    return { visited, found, linearChecks };
  }, [bsTarget]);

  const handleCopySimulationToTable = () => {
    if (!onPopulateObservationRows) return;
    const midChain = infBsTrace.visited.map((v) => `Mid[${v.mid}]=${v.val}`).join(' -> ');
    const rows: Array<[string, string, string, string]> = [
      [
        '1',
        `Aturan Gambar 1.11 (PR=${rulePr ? 'Ya' : 'Tidak'}, Tugas=${ruleChore ? 'Ya' : 'Tidak'}, Cuaca=${ruleWeather ? 'Cerah' : 'Hujan'})`,
        'Tree (Pohon Keputusan)',
        `${infRuleResult.path} (Hasil: ${infRuleResult.verdict})`,
      ],
      [
        '2',
        `Cari angka ${bsTarget} di [12..90] terurut (11 data)`,
        'Binary Search',
        `${infBsTrace.visited.length} cek (${midChain}) · ${infBsTrace.found ? 'Ketemu' : 'Tidak Ada'} (Linear butuh ${infBsTrace.linearChecks} cek)`,
      ],
      [
        '3',
        'Rute pengangkutan sampah antar TPS / jaringan pertemanan',
        'Graph (Graf)',
        'Simpul & sisi bebas (bisa 2 arah & membentuk siklus kembali ke TPS awal)',
      ],
      [
        '4',
        'Daftar absen 6 siswa masih acak & dicari 1 kali',
        'Linear Search',
        'Periksa urut indeks 0..5 tanpa perlu biaya pengurutan awal',
      ],
    ];
    onPopulateObservationRows(rows);
    setCopiedNotice('4 baris hasil uji simulasi berhasil disalin ke Tabel Pengamatan di bawah.');
  };

  const gradeRoman = gradeLevel === 7 ? 'VII' : gradeLevel === 8 ? 'VIII' : gradeLevel === 9 ? 'IX' : 'D';

  const domainMeta: Record<
    DomainKind,
    { label: string; caption: string; stages: Array<{ title: string; note: string }> }
  > = {
    IPA: {
      label: 'Diagram Eksperimen & Pengamatan Ilmiah',
      caption: 'Gunakan penggeser volume/skala untuk memahami pembacaan meniskus, variabel bebas, dan pencatatan data akurat.',
      stages: [
        { title: 'Variabel Bebas', note: 'Faktor yang sengaja diubah dalam pengamatan (misal volume/suhu).' },
        { title: 'Variabel Kontrol', note: 'Kondisi dijaga tetap agar hasil pengamatan adil dan terukur.' },
        { title: 'Variabel Terikat', note: 'Hasil perubahan yang diamati dan dicatat ke dalam tabel LKPD.' },
      ],
    },
    MTK: {
      label: 'Model Visual Geometri, Rasio & Koordinat',
      caption: 'Ubah faktor skala untuk melihat hubungan panjang, luas, dan perbandingan nilai secara proporsional.',
      stages: [
        { title: 'Identifikasi Diketahui', note: 'Petakan besaran awal, titik koordinat, atau suku perbandingan.' },
        { title: 'Model & Relasi', note: 'Nyatakan hubungan dalam rasio k, persamaan, atau bangun datar.' },
        { title: 'Verifikasi Hasil', note: 'Periksa kewajaran hasil menggunakan grafik dan satuan yang tepat.' },
      ],
    },
    BAHASA: {
      label: 'Peta Alur Struktur Teks & Unsur Kebahasaan',
      caption: 'Klik tiap tahapan struktur untuk memetakan gagasan pokok, kosakata baku/krama, serta pesan utama bacaan.',
      stages: [
        { title: '1. Orientasi / Pembuka', note: 'Pengenalan konteks, tokoh, latar, atau tesis awal wacana.' },
        { title: '2. Isi / Argumen Inti', note: 'Rangkaian peristiwa, fakta pendukung, atau dialog/teks utama.' },
        { title: '3. Simpulan / Amanat', note: 'Penegasan gagasan akhir, nilai moral, dan refleksi pembaca.' },
      ],
    },
    INF: {
      label: 'Diagram Alir Berpikir Komputasional (IPO)',
      caption: 'Telusuri alur Input → Proses → Output dan empat pilar berpikir komputasional sebelum mengisi analisis LKPD.',
      stages: [
        { title: 'Dekomposisi', note: 'Memecah persoalan kompleks menjadi sub-masalah kecil yang jelas.' },
        { title: 'Pengenalan Pola & Abstraksi', note: 'Menemukan kesamaan pola dan menyaring informasi penting saja.' },
        { title: 'Algoritma & Output', note: 'Menyusun langkah logis berurutan hingga menghasilkan keluaran tepat.' },
      ],
    },
    IPS: {
      label: 'Peta Interaksi Keruangan & Dinamika Sosial-Ekonomi',
      caption: 'Amati keterkaitan antarwilayah, aliran sumber daya, serta peran lembaga sosial dan pelaku ekonomi.',
      stages: [
        { title: 'Potensi Wilayah A', note: 'Kondisi geografis, sumber daya alam, dan keunggulan komparatif daerah.' },
        { title: 'Jalur Interaksi', note: 'Perdagangan, mobilitas penduduk, teknologi komunikasi, dan transportasi.' },
        { title: 'Dampak di Wilayah B', note: 'Pemenuhan kebutuhan, perubahan sosial, dan kemandirian ekonomi.' },
      ],
    },
    PPKN: {
      label: 'Bagan Pilar Nilai Pancasila, Norma & Konstitusi',
      caption: 'Hubungkan nilai dasar Pancasila dengan norma kehidupan sehari-hari serta praktik warga UPT SMPN 2 Gandusari.',
      stages: [
        { title: 'Nilai Dasar Pancasila', note: 'Landasan filosofis ketuhanan, kemanusiaan, persatuan, musyawarah, keadilan.' },
        { title: 'Norma & UUD 1945', note: 'Aturan tertulis dan tidak tertulis yang menjaga ketertiban bersama.' },
        { title: 'Aksi Kewargaan', note: 'Penerapan disiplin, toleransi, dan gotong royong di kelas dan masyarakat.' },
      ],
    },
    AGAMA: {
      label: 'Siklus Penghayatan Nilai Spiritualitas & Karakter',
      caption: 'Visualisasi keterkaitan pemahaman ajaran, keteladanan sikap, serta aksi nyata kasih dan akhlak mulia.',
      stages: [
        { title: 'Pemahaman Ajaran', note: 'Mempelajari sumber teks suci dan makna kebajikan sesuai kurikulum.' },
        { title: 'Pembiasaan Sikap', note: 'Menumbuhkan kejujuran, empati, syukur, dan kepedulian antarsesama.' },
        { title: 'Aksi Nyata', note: 'Mewujudkan kerukunan di sekolah, keluarga, dan lingkungan sekitar.' },
      ],
    },
    PJOK: {
      label: 'Skema Fase Gerak, Postur & Keselamatan Aktivitas',
      caption: 'Ikuti urutan pemanasan, teknik inti terukur, dan pendinginan agar praktik kebugaran aman dan efektif.',
      stages: [
        { title: 'Pemanasan (5–10 mnt)', note: 'Peregangan dinamis untuk menyiapkan sendi, otot, dan denyut nadi.' },
        { title: 'Gerak Inti Terkontrol', note: 'Pelaksanaan teknik dasar dengan koordinasi, keseimbangan, dan postur benar.' },
        { title: 'Pendinginan & Evaluasi', note: 'Penurunan intensitas bertahap disertai pengukuran kebugaran diri.' },
      ],
    },
    KARYA: {
      label: 'Cetak Biru Proses Desain Karya & Prakarya',
      caption: 'Rancang bentuk, proporsi bahan lokal, serta langkah pembuatan produk kreatif sebelum praktik.',
      stages: [
        { title: 'Eksplorasi Ide & Bahan', note: 'Memilih bahan aman, ramah lingkungan, dan sesuai fungsi karya.' },
        { title: 'Sketsa & Proporsi', note: 'Menggambar rancangan ukuran, komposisi warna, dan teknik sambung.' },
        { title: 'Pembuatan & Uji Karya', note: 'Eksekusi rapi serta evaluasi estetika, kekuatan, dan nilai guna.' },
      ],
    },
  };

  const info = domainMeta[domain];

  const renderSvg = () => {
    if (domain === 'IPA') {
      const liquidHeight = Math.round((ipaVolume / 100) * 110);
      const liquidY = 152 - liquidHeight;
      const tempC = Math.round(20 + ipaVolume * 0.6);
      return (
        <svg viewBox="0 0 640 210" className="w-full h-auto" role="img" aria-label="Visualisasi Pengamatan Laboratorium IPA">
          <defs>
            <pattern id="ipa-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="640" height="210" rx="8" fill="#F8FAFC" />
          <rect width="640" height="210" rx="8" fill="url(#ipa-grid)" />

          {/* Gelas Ukur */}
          <g transform="translate(55, 22)">
            <rect x="0" y="0" width="90" height="155" rx="6" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
            <rect x="4" y={liquidY} width="82" height={liquidHeight} rx="3" fill="#0EA5E9" fillOpacity="0.28" stroke="#0284C7" strokeWidth="1.5" />
            <path d={`M 4 ${liquidY} Q 45 ${liquidY + 6} 86 ${liquidY}`} fill="none" stroke="#0369A1" strokeWidth="2" />
            {[20, 40, 60, 80, 100].map((mark) => {
              const my = 152 - Math.round((mark / 100) * 110);
              return (
                <g key={mark}>
                  <line x1="65" y1={my} x2="88" y2={my} stroke="#475569" strokeWidth="1.2" />
                  <text x="58" y={my + 3} textAnchor="end" fontSize="9" fill="#475569" fontFamily="monospace">
                    {mark}
                  </text>
                </g>
              );
            })}
            <text x="45" y="175" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Volume: {ipaVolume} mL
            </text>
          </g>

          {/* Termometer */}
          <g transform="translate(195, 24)">
            <rect x="18" y="0" width="16" height="135" rx="8" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
            <circle cx="26" cy="140" r="14" fill="#DC2626" stroke="#334155" strokeWidth="2" />
            <rect
              x="22"
              y={132 - Math.round(((tempC - 20) / 60) * 108)}
              width="8"
              height={Math.round(((tempC - 20) / 60) * 108) + 8}
              fill="#DC2626"
            />
            <text x="26" y="173" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F172A">
              Suhu: {tempC}°C
            </text>
          </g>

          {/* Alur Variabel Pengamatan */}
          <g transform="translate(275, 28)">
            {[
              { x: 0, title: '1. Variabel Bebas', val: `Volume = ${ipaVolume} mL`, active: activeStage === 0, stroke: '#c05696' },
              { x: 118, title: '2. Variabel Kontrol', val: 'Waktu = 5 menit', active: activeStage === 1, stroke: '#059669' },
              { x: 236, title: '3. Variabel Terikat', val: `Hasil = ${tempC}°C`, active: activeStage === 2, stroke: '#D97706' },
            ].map((box, idx) => (
              <g key={box.title} transform={`translate(${box.x}, 0)`}>
                <rect
                  x="0"
                  y="14"
                  width="104"
                  height="86"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={box.active ? box.stroke : '#CBD5E1'}
                  strokeWidth={box.active ? '2.5' : '1.5'}
                />
                <text x="52" y="38" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">
                  {box.title}
                </text>
                <text x="52" y="62" textAnchor="middle" fontSize="10" fontWeight="600" fill={box.stroke} fontFamily="monospace">
                  {box.val}
                </text>
                <text x="52" y="84" textAnchor="middle" fontSize="8.5" fill="#64748B">
                  {idx === 0 ? 'Diubah pengamat' : idx === 1 ? 'Dijaga konstan' : 'Dicatat di tabel'}
                </text>
                {idx < 2 && <path d="M 106 57 L 116 57" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#arrow)" />}
              </g>
            ))}

            <rect x="0" y="118" width="340" height="44" rx="6" fill="#FDF4F9" stroke="#F2C6E1" strokeWidth="1.2" />
            <text x="14" y="137" fontSize="10" fontWeight="700" fill="#591A41">
              Catatan Pengamatan Mata Sejajar Meniskus:
            </text>
            <text x="14" y="152" fontSize="9.5" fill="#722454">
              Catat satuan baku SI &amp; ulangi pengukuran minimal 3 baris pada Tabel Pengamatan LKPD.
            </text>
          </g>
        </svg>
      );
    }

    if (domain === 'MTK') {
      const k = mtkScale;
      const baseW = 28;
      const scaledW = baseW * k;
      const baseH = 22;
      const scaledH = Math.min(115, baseH * k);
      return (
        <svg viewBox="0 0 640 210" className="w-full h-auto" role="img" aria-label="Visualisasi Model Matematika Rasio dan Koordinat">
          <defs>
            <pattern id="mtk-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="640" height="210" rx="8" fill="#F8FAFC" />
          <rect width="640" height="210" rx="8" fill="url(#mtk-grid)" />

          {/* Koordinat & Bangun Datar */}
          <g transform="translate(36, 20)">
            <line x1="20" y1="10" x2="20" y2="160" stroke="#334155" strokeWidth="1.8" />
            <line x1="10" y1="150" x2="260" y2="150" stroke="#334155" strokeWidth="1.8" />
            <rect x="20" y={150 - baseH} width={baseW} height={baseH} fill="#059669" fillOpacity="0.25" stroke="#059669" strokeWidth="2" />
            <rect
              x="95"
              y={150 - scaledH}
              width={scaledW}
              height={scaledH}
              fill="#C05696"
              fillOpacity="0.24"
              stroke="#8C2F68"
              strokeWidth="2"
            />
            <circle cx={95 + scaledW} cy={150 - scaledH} r="4.5" fill="#D97706" />
            <text x="34" y="166" fontSize="9.5" fill="#059669" fontWeight="700" fontFamily="monospace">
              Awal (1:{k})
            </text>
            <text x={95 + scaledW / 2} y="166" textAnchor="middle" fontSize="9.5" fill="#8C2F68" fontWeight="700" fontFamily="monospace">
              Skala k={k}
            </text>
            <text x={98 + scaledW} y={145 - scaledH} fontSize="9.5" fill="#B45309" fontWeight="700" fontFamily="monospace">
              P({k * 2}, {k * 3})
            </text>
          </g>

          {/* Perbandingan & Langkah Hitung */}
          <g transform="translate(335, 24)">
            <rect x="0" y="0" width="275" height="162" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
            <text x="16" y="24" fontSize="11" fontWeight="700" fill="#0F172A">
              Representasi Perbandingan &amp; Luas
            </text>
            <text x="16" y="46" fontSize="10" fill="#475569" fontFamily="monospace">
              Faktor skala (k) = {k}
            </text>
            <rect x="16" y="58" width="240" height="14" rx="4" fill="#E2E8F0" />
            <rect x="16" y="58" width={Math.min(240, k * 44)} height="14" rx="4" fill="#C05696" />
            <text x="16" y="92" fontSize="10" fill="#0F172A" fontFamily="monospace">
              Panjang: {2} &times; {k} = {2 * k} satuan
            </text>
            <text x="16" y="110" fontSize="10" fill="#0F172A" fontFamily="monospace">
              Lebar  : {3} &times; {k} = {3 * k} satuan
            </text>
            <text x="16" y="128" fontSize="10" fontWeight="700" fill="#059669" fontFamily="monospace">
              Luas   : {2 * k * 3 * k} satuan&sup2; (k&sup2; = {k * k}x)
            </text>
            <text x="16" y="148" fontSize="9" fill="#64748B">
              Gunakan pola hubungan ini saat mengisi Tabel Pengamatan.
            </text>
          </g>
        </svg>
      );
    }

    // Visual terstruktur 3-tahap kontekstual untuk BAHASA, INF, IPS, PPKN, AGAMA, PJOK, KARYA
    const accentByDomain: Record<DomainKind, [string, string, string]> = {
      IPA: ['#C05696', '#059669', '#D97706'],
      MTK: ['#8C2F68', '#059669', '#D97706'],
      BAHASA: ['#8C2F68', '#C05696', '#B45309'],
      INF: ['#8C2F68', '#6D28D9', '#059669'],
      IPS: ['#8C2F68', '#059669', '#C2410C'],
      PPKN: ['#B91C1C', '#8C2F68', '#059669'],
      AGAMA: ['#059669', '#C05696', '#B45309'],
      PJOK: ['#EA580C', '#C05696', '#059669'],
      KARYA: ['#8C2F68', '#C05696', '#059669'],
    };

    const colors = accentByDomain[domain];

    return (
      <svg viewBox="0 0 640 190" className="w-full h-auto" role="img" aria-label={info.label}>
        <defs>
          <pattern id="gen-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="640" height="190" rx="8" fill="#F8FAFC" />
        <rect width="640" height="190" rx="8" fill="url(#gen-grid)" />

        {/* Header Strip inside Diagram */}
        <rect x="20" y="16" width="600" height="28" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        <text x="32" y="34" fontSize="10.5" fontWeight="700" fill="#0F172A">
          {subjectName || subjectCode || 'Mata Pelajaran'} · Kelas {gradeRoman} · Bab {chapterNumber || 1}
        </text>
        <text x="606" y="34" textAnchor="end" fontSize="9.5" fontFamily="monospace" fill="#475569">
          {info.label}
        </text>

        {/* Three Connected Visual Stages */}
        {info.stages.map((st, idx) => {
          const x = 20 + idx * 206;
          const isActive = activeStage === idx;
          const stroke = colors[idx];
          return (
            <g key={st.title} transform={`translate(${x}, 58)`} onClick={() => setActiveStage(idx)} className="cursor-pointer">
              <rect
                x="0"
                y="0"
                width="188"
                height="112"
                rx="8"
                fill="#FFFFFF"
                stroke={isActive ? stroke : '#CBD5E1'}
                strokeWidth={isActive ? '2.4' : '1.4'}
              />
              <rect x="0" y="0" width="188" height="26" rx="8" fill={stroke} fillOpacity={isActive ? '0.16' : '0.08'} />
              <circle cx="18" cy="13" r="8" fill={stroke} />
              <text x="18" y="16.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF" fontFamily="monospace">
                {idx + 1}
              </text>
              <text x="34" y="16.5" fontSize="10" fontWeight="700" fill="#0F172A">
                {st.title.replace(/^\d+\.\s*/, '')}
              </text>

              {/* Domain-specific visual glyph inside each card */}
              {domain === 'INF' && (
                <g transform="translate(14, 34)">
                  <rect x="0" y="0" width="160" height="22" rx="4" fill="#F1F5F9" stroke="#CBD5E1" />
                  <text x="80" y="14" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#1E293B">
                    {idx === 0 ? 'INPUT -> Pecah Masalah' : idx === 1 ? 'PROSES -> Pola & Inti' : 'OUTPUT -> Algoritma'}
                  </text>
                </g>
              )}
              {domain === 'BAHASA' && (
                <g transform="translate(14, 34)">
                  <line x1="0" y1="6" x2="155" y2="6" stroke={stroke} strokeWidth="2" strokeDasharray="4 3" />
                  <line x1="0" y1="16" x2="115" y2="16" stroke="#94A3B8" strokeWidth="2" />
                </g>
              )}
              {domain === 'IPS' && (
                <g transform="translate(14, 34)">
                  <circle cx="24" cy="12" r="10" fill={stroke} fillOpacity="0.2" stroke={stroke} />
                  <path d="M 38 12 L 122 12" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="136" cy="12" r="10" fill="#059669" fillOpacity="0.2" stroke="#059669" />
                </g>
              )}
              {domain === 'PPKN' && (
                <g transform="translate(14, 34)">
                  <polygon points="80,0 156,12 156,22 4,22 4,12" fill={stroke} fillOpacity="0.14" stroke={stroke} />
                  <text x="80" y="16" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0F172A">
                    {idx === 0 ? 'SILA PANCASILA' : idx === 1 ? 'UUD NRI 1945' : 'WARGA SEKOLAH'}
                  </text>
                </g>
              )}
              {domain === 'AGAMA' && (
                <g transform="translate(14, 34)">
                  <rect x="4" y="2" width="152" height="20" rx="10" fill={stroke} fillOpacity="0.12" stroke={stroke} />
                  <text x="80" y="15" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#0F172A">
                    {idx === 0 ? 'Ilmu & Teks Suci' : idx === 1 ? 'Akhlak & Panca Cinta' : 'Amal & Kerukunan'}
                  </text>
                </g>
              )}
              {domain === 'PJOK' && (
                <g transform="translate(14, 34)">
                  <rect x="0" y="4" width="160" height="12" rx="6" fill="#E2E8F0" />
                  <rect x="0" y="4" width={idx === 0 ? 55 : idx === 1 ? 130 : 40} height="12" rx="6" fill={stroke} />
                  <text x="80" y="13" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F172A" fontFamily="monospace">
                    {idx === 0 ? 'Zona Ringan' : idx === 1 ? 'Zona Inti' : 'Pemulihan'}
                  </text>
                </g>
              )}
              {domain === 'KARYA' && (
                <g transform="translate(14, 34)">
                  <rect x="8" y="0" width="44" height="22" fill="none" stroke={stroke} strokeDasharray="3 2" />
                  <circle cx="88" cy="11" r="10" fill={stroke} fillOpacity="0.2" stroke={stroke} />
                  <polygon points="126,22 140,0 154,22" fill="#059669" fillOpacity="0.2" stroke="#059669" />
                </g>
              )}

              {/* Descriptive wrapped lines */}
              <foreignObject x="12" y="64" width="164" height="44">
                <p className="text-[10.5px] leading-snug text-slate-600 m-0">{st.note}</p>
              </foreignObject>

              {idx < 2 && (
                <path
                  d="M 190 56 L 204 56"
                  stroke="#64748B"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  if (compact && isInf9Bab1) {
    return (
      <div className="rounded-lg border-2 border-[#1d2a5a] bg-[#fcfaf4] p-3 overflow-hidden">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#1d2a5a] mb-2">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Eye className="w-3.5 h-3.5 text-[#006aa8] shrink-0" />
            <span className="truncate">Pratinjau Lab LKPD · Tree, Graph &amp; Binary Search</span>
          </span>
          <span className="font-mono text-[#d00074] shrink-0">Bab I · Kelas IX</span>
        </div>
        <svg viewBox="0 0 640 155" className="w-full h-auto" role="img" aria-label="Pratinjau Lab LKPD Informatika Kelas IX Bab 1">
          <rect width="640" height="155" rx="8" fill="#f7f3ea" />
          {/* Card 1: Rule Tree */}
          <rect x="14" y="14" width="194" height="127" rx="6" fill="#ffffff" stroke="#1d2a5a" strokeWidth="1.8" />
          <text x="26" y="34" fontSize="10" fontWeight="800" fill="#006aa8" fontFamily="monospace">
            1. POHON ATURAN (GBR 1.11)
          </text>
          <circle cx="111" cy="58" r="12" fill="#ffe800" stroke="#1d2a5a" strokeWidth="1.6" />
          <text x="111" y="61" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1d2a5a">
            PR?
          </text>
          <line x1="101" y1="68" x2="72" y2="96" stroke="#1d2a5a" strokeWidth="1.6" />
          <line x1="121" y1="68" x2="150" y2="96" stroke="#1d2a5a" strokeWidth="1.6" />
          <rect x="34" y="96" width="66" height="22" rx="4" fill="#fce6f2" stroke="#1d2a5a" strokeWidth="1.4" />
          <text x="67" y="110" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1d2a5a">
            Tidak Main
          </text>
          <rect x="118" y="96" width="76" height="22" rx="4" fill="#dcf5e8" stroke="#1d2a5a" strokeWidth="1.4" />
          <text x="156" y="110" textAnchor="middle" fontSize="8" fontWeight="700" fill="#136f45">
            Cek Lanjut
          </text>
          <text x="26" y="133" fontSize="8.5" fill="#3d4775">
            Root → Cabang → Leaf
          </text>

          {/* Card 2: Binary Search */}
          <rect x="223" y="14" width="194" height="127" rx="6" fill="#ffffff" stroke="#1d2a5a" strokeWidth="1.8" />
          <text x="235" y="34" fontSize="10" fontWeight="800" fill="#d00074" fontFamily="monospace">
            2. BINARY SEARCH [12..90]
          </text>
          {[12, 31, 45, 64, 81, 90].map((v, idx) => (
            <g key={v} transform={`translate(${235 + idx * 28}, 52)`}>
              <rect
                x="0"
                y="0"
                width="24"
                height="26"
                rx="3"
                fill={v === 64 ? '#136f45' : v === 45 ? '#ffe800' : '#e4f2fc'}
                stroke="#1d2a5a"
                strokeWidth="1.4"
              />
              <text x="12" y="16.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={v === 64 ? '#ffffff' : '#1d2a5a'}>
                {v}
              </text>
            </g>
          ))}
          <text x="235" y="102" fontSize="9.5" fontWeight="700" fill="#1d2a5a">
            Cari 64: cukup 4 cek (vs Linear 8)
          </text>
          <rect x="235" y="112" width="72" height="10" rx="2" fill="#006aa8" />
          <rect x="235" y="125" width="144" height="10" rx="2" fill="#d00074" />

          {/* Card 3: Graph vs Tree */}
          <rect x="432" y="14" width="194" height="127" rx="6" fill="#ffffff" stroke="#1d2a5a" strokeWidth="1.8" />
          <text x="444" y="34" fontSize="10" fontWeight="800" fill="#136f45" fontFamily="monospace">
            3. GRAPH (RUTE / JARINGAN)
          </text>
          <line x1="472" y1="68" x2="546" y2="56" stroke="#1d2a5a" strokeWidth="1.8" />
          <line x1="546" y1="56" x2="578" y2="108" stroke="#d00074" strokeWidth="2" />
          <line x1="472" y1="68" x2="510" y2="114" stroke="#1d2a5a" strokeWidth="1.8" />
          <line x1="510" y1="114" x2="546" y2="56" stroke="#1d2a5a" strokeWidth="1.8" />
          <circle cx="472" cy="68" r="11" fill="#ffe800" stroke="#1d2a5a" strokeWidth="1.6" />
          <circle cx="546" cy="56" r="11" fill="#fce6f2" stroke="#1d2a5a" strokeWidth="1.6" />
          <circle cx="578" cy="108" r="11" fill="#e4f2fc" stroke="#1d2a5a" strokeWidth="1.6" />
          <circle cx="510" cy="114" r="11" fill="#dcf5e8" stroke="#1d2a5a" strokeWidth="1.6" />
          <text x="444" y="133" fontSize="8.5" fill="#3d4775">
            Bebas arah &amp; boleh membentuk siklus
          </text>
        </svg>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700 mb-1.5">
          <span className="inline-flex items-center gap-1 truncate">
            <Eye className="w-3.5 h-3.5 text-blue-700 shrink-0" />
            <span className="truncate">{info.label}</span>
          </span>
          <span className="font-mono text-slate-500 shrink-0">Visual LKPD</span>
        </div>
        {renderSvg()}
      </div>
    );
  }

  if (isInf9Bab1) {
    return (
      <section className="bg-[#fcfaf4] border-2 border-[#1d2a5a] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1d2a5a]/25 pb-3">
          <div>
            <p className="text-xs font-mono font-bold text-[#006aa8] uppercase">
              Lab Simulasi LKPD Bab I · Informatika Kelas IX
            </p>
            <h3 className="text-sm sm:text-base font-extrabold text-[#1d2a5a] mt-0.5">
              Simulasi Tree Aturan, Binary Search &amp; Tree vs Graph
            </h3>
            <p className="text-xs text-[#3d4775] mt-0.5">
              Uji kondisi aturan dan pencarian data di sini, lalu salin hasilnya langsung ke Tabel Pengamatan Digital.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 shrink-0">
            {(
              [
                ['rule', '1. Pohon Aturan'],
                ['binary', '2. Binary Search'],
                ['compare', '3. Tree vs Graph'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setInfTab(k)}
                className={`px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border-2 border-[#1d2a5a] cursor-pointer ${
                  infTab === k ? 'bg-[#1d2a5a] text-white' : 'bg-white text-[#1d2a5a]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {infTab === 'rule' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              {(
                [
                  ['PR Sekolah Selesai?', rulePr, setRulePr],
                  ['Tugas Rumah Beres?', ruleChore, setRuleChore],
                  ['Cuaca Cerah?', ruleWeather, setRuleWeather],
                ] as const
              ).map(([label, val, setter]) => (
                <div key={label} className="flex items-center justify-between gap-2 bg-white border border-[#1d2a5a]/40 rounded-lg px-3 py-2">
                  <span className="text-xs font-semibold text-[#1d2a5a]">{label}</span>
                  <div className="inline-flex border border-[#1d2a5a] rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setter(true)}
                      className={`px-2.5 py-1 text-xs font-mono font-bold cursor-pointer ${
                        val ? 'bg-[#006aa8] text-white' : 'bg-white text-[#1d2a5a]'
                      }`}
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setter(false)}
                      className={`px-2.5 py-1 text-xs font-mono font-bold border-l border-[#1d2a5a] cursor-pointer ${
                        !val ? 'bg-[#ffe800] text-[#1d2a5a]' : 'bg-white text-[#1d2a5a]'
                      }`}
                    >
                      Tidak
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border-2 border-[#1d2a5a] rounded-lg p-3.5 space-y-2">
              <p className="font-mono text-[11px] font-bold uppercase text-[#3d4775]">Hasil Daun (Leaf) Gambar 1.11</p>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded border-2 border-[#1d2a5a] text-xs font-extrabold ${
                  infRuleResult.allowed ? 'bg-[#136f45] text-white' : 'bg-[#ff52b4] text-[#1d2a5a]'
                }`}
              >
                {infRuleResult.allowed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                <span>{infRuleResult.verdict}</span>
              </div>
              <p className="font-mono text-[11px] text-[#1d2a5a] bg-[#fff8b3] border border-[#1d2a5a]/40 rounded p-2">
                {infRuleResult.path}
              </p>
            </div>
          </div>
        )}

        {infTab === 'binary' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#1d2a5a] inline-flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#006aa8]" />
                <span>Pilih Target Uji di Daftar Terurut [12..90]:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[18, 39, 64, 50].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setBsTarget(t)}
                    className={`px-2.5 py-1 text-xs font-mono font-bold rounded border border-[#1d2a5a] cursor-pointer ${
                      bsTarget === t ? 'bg-[#006aa8] text-white' : 'bg-white text-[#1d2a5a]'
                    }`}
                  >
                    {t === 50 ? '50 (Tidak Ada)' : `Cari ${t}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-11 gap-1">
              {INF9_BS_ARRAY.map((val, idx) => {
                const hit = infBsTrace.visited.find((v) => v.mid === idx);
                const isLastMatch = hit && infBsTrace.found && val === bsTarget;
                return (
                  <div
                    key={val}
                    className={`text-center py-1.5 px-1 rounded border font-mono text-xs font-bold tabular-nums ${
                      isLastMatch
                        ? 'bg-[#136f45] text-white border-[#1d2a5a]'
                        : hit
                          ? 'bg-[#ffe800] text-[#1d2a5a] border-[#1d2a5a]'
                          : 'bg-white text-[#1d2a5a] border-slate-300'
                    }`}
                  >
                    <div>{val}</div>
                    <div className="text-[10px] opacity-75">[{idx}]</div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-[#1d2a5a] rounded-lg p-3 text-xs text-[#1d2a5a] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Jejak Mid:</strong>{' '}
                <span className="font-mono">
                  {infBsTrace.visited.map((v) => `[${v.mid}]=${v.val} (${v.dir})`).join(' → ')}
                </span>
              </span>
              <span className="font-mono font-bold text-[#006aa8] tabular-nums">
                Binary: {infBsTrace.visited.length} cek vs Linear: {infBsTrace.linearChecks} cek
              </span>
            </div>
          </div>
        )}

        {infTab === 'compare' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white border-2 border-[#1d2a5a] rounded-lg p-3 space-y-1.5">
              <p className="font-bold text-[#006aa8] flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" />
                <span>Tree (Pohon Hierarkis)</span>
              </p>
              <p className="text-[#3d4775]">
                Root berada di atas, cabang turun ke Leaf, setiap simpul punya tepat 1 Parent (kecuali Root), dan <strong>tidak memiliki siklus</strong>. Contoh: Folder komputer, aturan main.
              </p>
            </div>
            <div className="bg-white border-2 border-[#1d2a5a] rounded-lg p-3 space-y-1.5">
              <p className="font-bold text-[#d00074] flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5" />
                <span>Graph (Jaringan Bebas)</span>
              </p>
              <p className="text-[#3d4775]">
                Simpul dan sisi dapat terhubung bebas satu arah maupun dua arah, tidak wajib ada puncak hierarki, dan <strong>boleh membentuk siklus</strong>. Contoh: Rute truk sampah TPS, media sosial.
              </p>
            </div>
          </div>
        )}

        {onPopulateObservationRows && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1d2a5a]/25">
            <button
              type="button"
              onClick={handleCopySimulationToTable}
              className="px-3.5 py-2 bg-[#ffe800] hover:bg-[#f5dc00] text-[#1d2a5a] border-2 border-[#1d2a5a] rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>Salin Hasil Simulasi ke Tabel Pengamatan</span>
            </button>
            {copiedNotice && <span className="text-xs font-semibold text-[#136f45]">{copiedNotice}</span>}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-blue-700 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Visualisasi Panduan LKPD · {subjectName || subjectCode || 'Mata Pelajaran'}</span>
          </p>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">{info.label}</h3>
          <p className="text-xs text-slate-600 mt-0.5">{info.caption}</p>
        </div>

        {/* Interactive Stage Selector */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
          {info.stages.map((st, idx) => (
            <button
              key={st.title}
              type="button"
              onClick={() => setActiveStage(idx)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeStage === idx ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tahap {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Domain Interactive Control for IPA & MTK */}
      {domain === 'IPA' && (
        <div className="flex flex-wrap items-center gap-4 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
          <label htmlFor="ipa-vol-slider" className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-700" />
            <span>Simulasi Volume Pengukuran:</span>
          </label>
          <input
            id="ipa-vol-slider"
            type="range"
            min={20}
            max={100}
            step={5}
            value={ipaVolume}
            onChange={(e) => setIpaVolume(Number(e.target.value))}
            className="w-44 accent-blue-700 cursor-pointer"
          />
          <span className="font-mono font-bold text-blue-800 tabular-nums">{ipaVolume} mL</span>
        </div>
      )}

      {domain === 'MTK' && (
        <div className="flex flex-wrap items-center gap-4 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
          <label htmlFor="mtk-scale-slider" className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5 text-blue-700" />
            <span>Eksplorasi Faktor Skala (k):</span>
          </label>
          <input
            id="mtk-scale-slider"
            type="range"
            min={1}
            max={5}
            step={1}
            value={mtkScale}
            onChange={(e) => setMtkScale(Number(e.target.value))}
            className="w-40 accent-blue-700 cursor-pointer"
          />
          <span className="font-mono font-bold text-blue-800 tabular-nums">k = {mtkScale}</span>
        </div>
      )}

      <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
        {renderSvg()}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
        <span>
          <strong className="text-slate-900">Fokus Tahap {activeStage + 1}:</strong> {info.stages[activeStage].title} —{' '}
          {info.stages[activeStage].note}
        </span>
        <span className="font-mono text-slate-500 truncate max-w-xs" title={title}>
          UPT SMPN 2 Gandusari
        </span>
      </div>
    </section>
  );
};
