import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'data',
  '.git',
  '.aistudio',
  'coverage',
]);

const EXCLUDED_FILES = new Set(['.DS_Store', 'bun.lock']);

function isExcludedFile(relPath: string, name: string): boolean {
  if (EXCLUDED_FILES.has(name)) return true;
  if (name.startsWith('.env') && name !== '.env.example') return true;
  if (name.endsWith('.db') || name.endsWith('.db-wal') || name.endsWith('.db-shm')) return true;
  if (name.endsWith('.log') || name.endsWith('.zip')) return true;
  // Never bundle private student grade CSVs, roster JSON, or Railway dashboard screenshots into public GitHub exports
  if (relPath.startsWith('server/data/')) return true;
  if (
    relPath.startsWith('public/assets/aistudio/') &&
    (name.startsWith('Screenshot_') || name.startsWith('KONVERSI_NILAI_') || name.startsWith('Desain_Ulang_Visual_'))
  ) {
    return true;
  }
  return false;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function createZipFromEntries(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2) & 0x1f) >>> 0);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const raw = entry.data;
    const deflated = zlib.deflateRawSync(raw, { level: 6 });
    const useDeflate = deflated.length < raw.length;
    const payload = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(raw);
    const nameBuf = Buffer.from(entry.name, 'utf8');

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localParts.push(localHeader, nameBuf, payload);
    centralParts.push(centralHeader, nameBuf);

    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
}

function collectProjectFiles(rootDir: string, currentDir: string, out: Array<{ relPath: string; fullPath: string }>) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink()) continue;

    if (stat.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      collectProjectFiles(rootDir, fullPath, out);
    } else if (stat.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      if (isExcludedFile(relPath, entry.name)) continue;
      out.push({ relPath, fullPath });
    }
  }
}

export function buildProjectSourceZip(rootDir: string = process.cwd()): { buffer: Buffer; fileCount: number } {
  const files: Array<{ relPath: string; fullPath: string }> = [];
  collectProjectFiles(rootDir, rootDir, files);
  const entries = files.map((f) => ({ name: f.relPath, data: fs.readFileSync(f.fullPath) }));
  return {
    buffer: createZipFromEntries(entries),
    fileCount: entries.length,
  };
}

export interface StudentRosterEntry {
  no: number;
  grade: number;
  classLetter: string;
  className: string;
  name: string;
  email: string;
  nisn: string;
  religion: string;
}

export function loadStudentRoster(rootDir: string = process.cwd()): StudentRosterEntry[] {
  const rosterPath = path.join(rootDir, 'server', 'data', 'smpn2_students_roster.json');
  if (!fs.existsSync(rosterPath)) return [];
  return JSON.parse(fs.readFileSync(rosterPath, 'utf8')) as StudentRosterEntry[];
}

function toImportCsv(rows: StudentRosterEntry[], universalPassword: string): string {
  const header = 'name,email,password,role_code,class_name,religion,specialty,nisn_or_nip,child_email';
  const lines = rows.map(
    (r) => `${r.name},${r.email},${universalPassword},SISWA,${r.className},${r.religion},,${r.nisn},`
  );
  return [header, ...lines].join('\n') + '\n';
}

export function buildStudentRosterZip(
  universalPassword: string = 'Smpn2Gandusari2026!',
  rootDir: string = process.cwd()
): { buffer: Buffer; studentCount: number } {
  const students = loadStudentRoster(rootDir);
  if (students.length === 0) {
    throw new Error('Data daftar siswa UPT SMPN 2 Gandusari belum tersedia.');
  }

  const g7a = students.filter((s) => s.grade === 7 && s.classLetter <= 'E');
  const g7b = students.filter((s) => s.grade === 7 && s.classLetter > 'E');
  const g8a = students.filter((s) => s.grade === 8 && s.classLetter <= 'E');
  const g8b = students.filter((s) => s.grade === 8 && s.classLetter > 'E');
  const g9a = students.filter((s) => s.grade === 9 && s.classLetter <= 'E');
  const g9b = students.filter((s) => s.grade === 9 && s.classLetter > 'E');

  const excelHeader = 'No;Kelas;Nama Lengkap;Email Login LMS;Password Universal;Agama;NISN Sistem';
  const excelRows = students.map(
    (s) => `${s.no};${s.className};${s.name};${s.email};${universalPassword};${s.religion};${s.nisn}`
  );
  const excelCsv = '\uFEFF' + [excelHeader, ...excelRows].join('\r\n') + '\r\n';

  const readmeTxt = [
    'PAKET AKUN SISWA UPT SMPN 2 GANDUSARI (923 SISWA)',
    `Password Universal: ${universalPassword}`,
    '',
    'CARA IMPOR KE WEBSITE LMS (RAILWAY):',
    '1. Buka website LMS Anda lalu login sebagai Administrator.',
    '2. Masuk ke menu Administrasi & Moodle -> tab Pengguna & Impor CSV.',
    '3. Di bagian "Impor Massal CSV Seluruh Elemen Sekolah", klik "Pilih Berkas CSV".',
    '4. Unggah dan klik "Impor Akun Massal" secara berurutan untuk 6 file batch:',
    '   - 1_impor_kelas_7_7A-7E.csv (160 siswa)',
    '   - 2_impor_kelas_7_7F-7J.csv (160 siswa)',
    '   - 3_impor_kelas_8_8A-8E.csv (150 siswa)',
    '   - 4_impor_kelas_8_8F-8J.csv (142 siswa)',
    '   - 5_impor_kelas_9_9A-9E.csv (157 siswa)',
    '   - 6_impor_kelas_9_9F-9J.csv (154 siswa)',
    '   (Pemecahan 6 batch ~150 siswa memastikan impor cepat dan bebas timeout server.)',
    '5. File DAFTAR_AKUN_LOGIN_923_SISWA_EXCEL.csv dapat dibuka di Microsoft Excel untuk dibagikan ke wali kelas & siswa.',
    '6. Catatan Agama: Default seluruh siswa diisi Islam; siswa non-Islam dapat diubah agamanya di file CSV sebelum impor atau melalui menu Admin.',
    '',
  ].join('\r\n');

  const entries: Array<{ name: string; data: Buffer }> = [
    { name: 'BACA_PANDUAN_IMPOR.txt', data: Buffer.from(readmeTxt, 'utf8') },
    { name: 'DAFTAR_AKUN_LOGIN_923_SISWA_EXCEL.csv', data: Buffer.from(excelCsv, 'utf8') },
    { name: '1_impor_kelas_7_7A-7E.csv', data: Buffer.from(toImportCsv(g7a, universalPassword), 'utf8') },
    { name: '2_impor_kelas_7_7F-7J.csv', data: Buffer.from(toImportCsv(g7b, universalPassword), 'utf8') },
    { name: '3_impor_kelas_8_8A-8E.csv', data: Buffer.from(toImportCsv(g8a, universalPassword), 'utf8') },
    { name: '4_impor_kelas_8_8F-8J.csv', data: Buffer.from(toImportCsv(g8b, universalPassword), 'utf8') },
    { name: '5_impor_kelas_9_9A-9E.csv', data: Buffer.from(toImportCsv(g9a, universalPassword), 'utf8') },
    { name: '6_impor_kelas_9_9F-9J.csv', data: Buffer.from(toImportCsv(g9b, universalPassword), 'utf8') },
    { name: '0_impor_semua_923_siswa_gabungan.csv', data: Buffer.from(toImportCsv(students, universalPassword), 'utf8') },
  ];

  return {
    buffer: createZipFromEntries(entries),
    studentCount: students.length,
  };
}
