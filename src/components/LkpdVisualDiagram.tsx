import React, { useState } from 'react';
import { Eye, Layers, Ruler, SlidersHorizontal } from 'lucide-react';

interface LkpdVisualDiagramProps {
  subjectCode?: string;
  subjectName?: string;
  title: string;
  gradeLevel?: number;
  chapterNumber?: number;
  compact?: boolean;
}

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
}) => {
  const domain = resolveDomain(subjectCode);

  // Interactive parameters so every LKPD visual is inspectable and alive
  const [ipaVolume, setIpaVolume] = useState<number>(60);
  const [mtkScale, setMtkScale] = useState<number>(3);
  const [activeStage, setActiveStage] = useState<number>(0);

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
