import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import db from './db.ts';

const globalForAuth = globalThis as unknown as { __smpSessionSecret?: string };

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (globalForAuth.__smpSessionSecret) {
    return globalForAuth.__smpSessionSecret;
  }
  try {
    const row = db
      .prepare("SELECT value FROM system_settings WHERE key = 'session_secret'")
      .get() as { value: string } | undefined;
    if (row?.value && row.value.length >= 32) {
      globalForAuth.__smpSessionSecret = row.value;
      return row.value;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('session_secret', ?)").run(generated);
    globalForAuth.__smpSessionSecret = generated;
    return generated;
  } catch {
    const fallback = crypto.randomBytes(32).toString('hex');
    globalForAuth.__smpSessionSecret = fallback;
    return fallback;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role_code: 'ADMIN' | 'KEPSEK' | 'GURU' | 'SISWA' | 'ORTU';
  avatar_initials: string;
  is_demo: number;
  student_id?: number;
  grade_level?: number;
  religion?: string;
  class_id?: number;
  class_name?: string;
  teacher_id?: number;
  subject_id?: number | null;
  subject_name?: string | null;
  religion_scope?: string | null;
  parent_student_id?: number;
}

interface TokenPayload {
  uid: number;
  role: string;
  exp: number;
}

export function signAuthToken(userId: number, roleCode: string): string {
  const payload: TokenPayload = {
    uid: userId,
    role: roleCode,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.uid || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function loadFullUser(userId: number): AuthUser | null {
  const user = db
    .prepare('SELECT id, name, email, role_code, avatar_initials, is_demo, is_active FROM users WHERE id = ?')
    .get(userId) as {
      id: number;
      name: string;
      email: string;
      role_code: AuthUser['role_code'];
      avatar_initials: string;
      is_demo: number;
      is_active: number;
    } | undefined;

  if (!user || !user.is_active) return null;

  const full: AuthUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role_code: user.role_code,
    avatar_initials: user.avatar_initials,
    is_demo: user.is_demo,
  };

  if (user.role_code === 'SISWA') {
    const stu = db
      .prepare(
        `SELECT s.id as student_id, s.grade_level, s.religion, s.class_id, c.name as class_name
         FROM students s JOIN classes c ON s.class_id = c.id WHERE s.user_id = ?`
      )
      .get(user.id) as {
        student_id: number;
        grade_level: number;
        religion: string;
        class_id: number;
        class_name: string;
      } | undefined;
    if (stu) {
      full.student_id = stu.student_id;
      full.grade_level = stu.grade_level;
      full.religion = stu.religion;
      full.class_id = stu.class_id;
      full.class_name = stu.class_name;
    }
  } else if (user.role_code === 'GURU') {
    const t = db
      .prepare(
        `SELECT t.id as teacher_id, t.religion_scope, t.subject_id, s.name as subject_name
         FROM teachers t
         LEFT JOIN subjects s ON t.subject_id = s.id
         WHERE t.user_id = ?`
      )
      .get(user.id) as
      | { teacher_id: number; religion_scope: string | null; subject_id: number | null; subject_name: string | null }
      | undefined;
    if (t) {
      full.teacher_id = t.teacher_id;
      full.religion_scope = t.religion_scope;
      full.subject_id = t.subject_id;
      full.subject_name = t.subject_name;
    }
  } else if (user.role_code === 'ORTU') {
    const p = db
      .prepare('SELECT student_id FROM parents WHERE user_id = ?')
      .get(user.id) as { student_id: number } | undefined;
    if (p) {
      full.parent_student_id = p.student_id;
    }
  }

  return full;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }

  const payload = verifyAuthToken(match[1]);
  if (!payload) {
    res.status(401).json({ error: 'Sesi kedaluwarsa atau tidak valid. Silakan masuk kembali.' });
    return;
  }

  const fullUser = loadFullUser(payload.uid);
  if (!fullUser) {
    res.status(401).json({ error: 'Akun pengguna tidak aktif atau tidak ditemukan.' });
    return;
  }

  req.user = fullUser;
  next();
}

export function requireRole(...allowedRoles: AuthUser['role_code'][]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role_code)) {
      res.status(403).json({ error: 'Akses ditolak: Anda tidak memiliki kewenangan untuk fitur ini.' });
      return;
    }
    next();
  };
}

export function canUserAccessCourse(user: AuthUser, courseId: number): boolean {
  const course = db
    .prepare(
      `SELECT c.id, c.subject_id, c.grade_level, c.class_id, c.teacher_id, s.is_religion, s.religion_name
       FROM courses c
       JOIN subjects s ON c.subject_id = s.id
       WHERE c.id = ?`
    )
    .get(courseId) as {
      id: number;
      subject_id: number;
      grade_level: number;
      class_id: number;
      teacher_id: number;
      is_religion: number;
      religion_name: string | null;
    } | undefined;

  if (!course) return false;

  if (user.role_code === 'ADMIN' || user.role_code === 'KEPSEK') {
    return true;
  }

  if (user.role_code === 'GURU') {
    // Religion teacher strictly restricted to their assigned religion scope
    if (course.is_religion && user.religion_scope && course.religion_name !== user.religion_scope) {
      return false;
    }
    if (user.subject_id && course.subject_id === user.subject_id) {
      return true;
    }
    return course.teacher_id === user.teacher_id;
  }

  if (user.role_code === 'SISWA') {
    if (course.grade_level !== user.grade_level) return false;
    if (course.class_id !== user.class_id) return false;
    if (course.is_religion && course.religion_name !== user.religion) return false;
    return true;
  }

  if (user.role_code === 'ORTU' && user.parent_student_id) {
    const stu = db
      .prepare('SELECT grade_level, class_id, religion FROM students WHERE id = ?')
      .get(user.parent_student_id) as { grade_level: number; class_id: number; religion: string } | undefined;
    if (!stu) return false;
    if (course.grade_level !== stu.grade_level || course.class_id !== stu.class_id) return false;
    if (course.is_religion && course.religion_name !== stu.religion) return false;
    return true;
  }

  return false;
}

export function logAudit(user: AuthUser | undefined, action: string, resource: string, detail: string): void {
  db.prepare(
    'INSERT INTO audit_logs (user_id, user_email, action, resource, detail) VALUES (?, ?, ?, ?, ?)'
  ).run(user?.id ?? null, user?.email ?? 'system', action, resource, detail);
}
