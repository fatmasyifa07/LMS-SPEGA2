import { Router } from 'express';
import db from './db.ts';
import {
  AuthedRequest,
  canUserAccessCourse,
  hashPassword,
  loadFullUser,
  logAudit,
  requireAuth,
  requireRole,
  signAuthToken,
  verifyPassword,
} from './auth.ts';
import {
  callMoodleRestApi,
  exportQuestionsToGift,
  exportQuestionsToMoodleXml,
  getPublicMoodleConfig,
  parseGiftQuestions,
  testMoodleConnection,
  validateMoodleBaseUrl,
} from './moodle.ts';
import { askStudentLearningAssistant, generateTeacherDraft } from './gemini.ts';
import { buildProjectSourceZip, buildStudentRosterZip, loadStudentRoster } from './projectExport.ts';
import { SUBJECT_ADMIN_ACCOUNTS, SUBJECT_ADMIN_DEFAULT_PASSWORD } from './seed.ts';

const router = Router();

function recalculateStudentCourseGrade(studentId: number, courseId: number, semesterCode = 'Ganjil'): void {
  const policy = db.prepare('SELECT * FROM grading_policies LIMIT 1').get() as {
    kktp_threshold: number;
    weight_formative: number;
    weight_lkpd: number;
    weight_project: number;
    weight_summative: number;
  };

  // Formative avg
  const fmtRow = db
    .prepare(
      `SELECT AVG(qa.total_score) as avg_score
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       WHERE qa.student_id = ? AND q.course_id = ? AND q.assessment_kind IN ('Formatif', 'Diagnostik') AND qa.status = 'Selesai'`
    )
    .get(studentId, courseId) as { avg_score: number | null };

  // Summative avg
  const sumRow = db
    .prepare(
      `SELECT AVG(qa.total_score) as avg_score
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       WHERE qa.student_id = ? AND q.course_id = ? AND q.assessment_kind IN ('Sumatif Bab', 'Sumatif Semester') AND qa.status = 'Selesai'`
    )
    .get(studentId, courseId) as { avg_score: number | null };

  // LKPD avg
  const lkpdRow = db
    .prepare(
      `SELECT AVG(ws.score) as avg_score
       FROM worksheet_submissions ws
       JOIN worksheets w ON ws.worksheet_id = w.id
       JOIN learning_modules lm ON w.module_id = lm.id
       WHERE ws.student_id = ? AND lm.course_id = ? AND ws.score IS NOT NULL`
    )
    .get(studentId, courseId) as { avg_score: number | null };

  // Project avg
  const projRow = db
    .prepare(
      `SELECT AVG(ps.score) as avg_score
       FROM project_submissions ps
       JOIN projects p ON ps.project_id = p.id
       JOIN learning_modules lm ON p.module_id = lm.id
       WHERE ps.student_id = ? AND lm.course_id = ? AND ps.score IS NOT NULL`
    )
    .get(studentId, courseId) as { avg_score: number | null };

  const existing = db
    .prepare('SELECT * FROM grades WHERE student_id = ? AND course_id = ? AND semester_code = ?')
    .get(studentId, courseId, semesterCode) as {
      formative_avg: number;
      summative_avg: number;
      lkpd_avg: number;
      project_avg: number;
      attitude_score: number;
    } | undefined;

  const formative = fmtRow.avg_score ?? existing?.formative_avg ?? 0;
  const summative = sumRow.avg_score ?? existing?.summative_avg ?? 0;
  const lkpd = lkpdRow.avg_score ?? existing?.lkpd_avg ?? 0;
  const project = projRow.avg_score ?? existing?.project_avg ?? 0;
  const attitude = existing?.attitude_score ?? 88;

  const totalWeight =
    (policy?.weight_formative || 25) +
    (policy?.weight_lkpd || 20) +
    (policy?.weight_project || 25) +
    (policy?.weight_summative || 30);

  const finalScore =
    totalWeight > 0
      ? Number(
          (
            (formative * (policy?.weight_formative || 25) +
              lkpd * (policy?.weight_lkpd || 20) +
              project * (policy?.weight_project || 25) +
              summative * (policy?.weight_summative || 30)) /
            totalWeight
          ).toFixed(1)
        )
      : 0;

  const kktp = policy?.kktp_threshold || 75;
  const remedialStatus = finalScore === 0 ? 'Belum Dinilai' : finalScore >= kktp ? 'Tuntas' : 'Perlu Remedial';

  db.prepare(
    `INSERT INTO grades (student_id, course_id, semester_code, formative_avg, summative_avg, lkpd_avg, project_avg, attitude_score, final_score, is_published, remedial_status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'))
     ON CONFLICT(student_id, course_id, semester_code) DO UPDATE SET
       formative_avg = excluded.formative_avg,
       summative_avg = excluded.summative_avg,
       lkpd_avg = excluded.lkpd_avg,
       project_avg = excluded.project_avg,
       final_score = excluded.final_score,
       remedial_status = excluded.remedial_status,
       updated_at = datetime('now')`
  ).run(studentId, courseId, semesterCode, formative, summative, lkpd, project, attitude, finalScore, remedialStatus);
}

// ---------- AUTH ROUTES ----------
router.get('/auth/status', (_req, res) => {
  const claimed = db.prepare("SELECT value FROM system_settings WHERE key = 'admin_claimed'").get() as { value: string } | undefined;
  const demoSetting = db.prepare("SELECT value FROM system_settings WHERE key = 'show_demo_accounts'").get() as { value: string } | undefined;
  const envHideDemo = process.env.SHOW_DEMO_ACCOUNTS === 'false';
  const showDemoAccounts = !envHideDemo && demoSetting?.value !== 'false';
  const moodle = getPublicMoodleConfig();
  const demoAccounts = showDemoAccounts
    ? db.prepare('SELECT id, name, email, role_code FROM users WHERE is_demo = 1 AND is_active = 1 ORDER BY id ASC').all()
    : [];

  res.json({
    mode: moodle.mode,
    adminClaimed: Boolean(claimed?.value === 'true'),
    adminEnvConfigured: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0),
    showDemoAccounts,
    demoAccounts,
  });
});

router.post('/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
    return;
  }

  const user = db
    .prepare('SELECT id, email, password_hash, role_code, is_active FROM users WHERE lower(email) = lower(?)')
    .get(email.trim()) as {
      id: number;
      email: string;
      password_hash: string;
      role_code: string;
      is_active: number;
    } | undefined;

  if (!user || !user.is_active) {
    res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
    return;
  }

  // If ADMIN_PASSCODE env is configured, allow it for ADMIN login
  let valid = verifyPassword(password, user.password_hash);
  if (!valid && user.role_code === 'ADMIN' && process.env.ADMIN_PASSCODE && password === process.env.ADMIN_PASSCODE) {
    valid = true;
  }

  if (!valid) {
    res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
    return;
  }

  const fullUser = loadFullUser(user.id);
  if (!fullUser) {
    res.status(401).json({ error: 'Akun tidak aktif.' });
    return;
  }

  const token = signAuthToken(fullUser.id, fullUser.role_code);
  logAudit(fullUser, 'LOGIN', 'auth', `Pengguna ${fullUser.email} (${fullUser.role_code}) masuk ke sistem.`);
  res.json({ token, user: fullUser });
});

router.post('/auth/claim-admin', (req, res) => {
  const claimed = db.prepare("SELECT value FROM system_settings WHERE key = 'admin_claimed'").get() as { value: string } | undefined;
  if (claimed?.value === 'true' || (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0)) {
    res.status(403).json({ error: 'Kata sandi administrator produksi sudah ditetapkan.' });
    return;
  }
  const { newPassword } = req.body as { newPassword?: string };
  if (!newPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Kata sandi administrator baru minimal 8 karakter.' });
    return;
  }

  const newHash = hashPassword(newPassword);
  db.prepare("UPDATE users SET password_hash = ?, is_demo = 0 WHERE email = 'admin@smpdigital.sch.id'").run(newHash);
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('admin_claimed', 'true')").run();
  logAudit(undefined, 'ADMIN_CLAIMED', 'auth', 'Kata sandi administrator ditetapkan melalui pengaturan awal.');
  res.json({ ok: true, message: 'Kata sandi administrator berhasil ditetapkan.' });
});

router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

router.post('/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Kata sandi lama dan kata sandi baru minimal 8 karakter wajib diisi.' });
    return;
  }
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as { password_hash: string } | undefined;
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ?, is_demo = 0 WHERE id = ?').run(hashPassword(newPassword), req.user!.id);
  logAudit(req.user, 'CHANGE_PASSWORD', 'auth', `Pengguna ${req.user!.email} memperbarui kata sandi.`);
  res.json({ ok: true, message: 'Kata sandi berhasil diperbarui.' });
});

// ---------- DASHBOARD ----------
router.get('/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const moodle = getPublicMoodleConfig();
  const announcements = db
    .prepare(
      "SELECT id, title, content, target_role, created_at FROM announcements WHERE target_role = 'ALL' OR target_role = ? ORDER BY id DESC LIMIT 5"
    )
    .all(user.role_code);
  const unreadNotifCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0').get(user.id) as { cnt: number }
  ).cnt;

  if (user.role_code === 'SISWA') {
    const courses = db
      .prepare(
        `SELECT c.id, c.title, c.short_name, s.name as subject_name, s.code as subject_code, s.category,
                u.name as teacher_name,
                COALESCE((SELECT AVG(lp.completion_pct) FROM learning_progress lp WHERE lp.student_id = ? AND lp.course_id = c.id), 0) as progress_pct,
                COALESCE((SELECT g.final_score FROM grades g WHERE g.student_id = ? AND g.course_id = c.id AND g.is_published = 1 LIMIT 1), 0) as latest_grade
         FROM courses c
         JOIN subjects s ON c.subject_id = s.id
         JOIN teachers t ON c.teacher_id = t.id
         JOIN users u ON t.user_id = u.id
         WHERE c.grade_level = ? AND c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?)
         ORDER BY s.id ASC`
      )
      .all(user.student_id, user.student_id, user.grade_level, user.class_id, user.religion) as Array<Record<string, unknown>>;

    const pendingLkpd = db
      .prepare(
        `SELECT w.id, w.title, w.due_date, c.id as course_id, c.title as course_title
         FROM worksheets w
         JOIN learning_modules lm ON w.module_id = lm.id
         JOIN courses c ON lm.course_id = c.id
         JOIN subjects s ON c.subject_id = s.id
         LEFT JOIN worksheet_submissions ws ON ws.worksheet_id = w.id AND ws.student_id = ?
         WHERE c.grade_level = ? AND c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?) AND ws.id IS NULL
         LIMIT 6`
      )
      .all(user.student_id, user.grade_level, user.class_id, user.religion);

    const upcomingQuizzes = db
      .prepare(
        `SELECT q.id, q.title, q.assessment_kind, q.time_limit_minutes, c.id as course_id, c.title as course_title
         FROM quizzes q
         JOIN courses c ON q.course_id = c.id
         JOIN subjects s ON c.subject_id = s.id
         WHERE c.grade_level = ? AND c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?) AND q.status = 'Dipublikasikan'
         ORDER BY q.id ASC LIMIT 6`
      )
      .all(user.grade_level, user.class_id, user.religion);

    const avgProgress =
      courses.length > 0
        ? Math.round(courses.reduce((acc, c) => acc + Number(c.progress_pct || 0), 0) / courses.length)
        : 0;

    res.json({
      role: user.role_code,
      moodleMode: moodle.mode,
      moodleStatus: moodle.connection_status,
      unreadNotifCount,
      announcements,
      summary: {
        enrolledCourses: courses.length,
        avgProgress,
        pendingTasks: pendingLkpd.length,
        upcomingQuizzesCount: upcomingQuizzes.length,
      },
      courses,
      pendingLkpd,
      upcomingQuizzes,
    });
    return;
  }

  if (user.role_code === 'GURU') {
    const subId = user.subject_id ?? null;
    const courses = db
      .prepare(
        `SELECT c.id, c.title, c.short_name, c.grade_level, cl.name as class_name, s.name as subject_name,
                (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.course_id = c.id) as student_count,
                (SELECT COUNT(*) FROM learning_modules lm WHERE lm.course_id = c.id) as module_count
         FROM courses c
         JOIN classes cl ON c.class_id = cl.id
         JOIN subjects s ON c.subject_id = s.id
         WHERE (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))
         ORDER BY c.grade_level ASC, cl.name ASC, s.name ASC`
      )
      .all(user.teacher_id, subId, subId);

    const ungradedAttempts = db
      .prepare(
        `SELECT qa.id, q.title as quiz_title, u.name as student_name, c.id as course_id, c.title as course_title, qa.submitted_at
         FROM quiz_attempts qa
         JOIN quizzes q ON qa.quiz_id = q.id
         JOIN courses c ON q.course_id = c.id
         JOIN students st ON qa.student_id = st.id
         JOIN users u ON st.user_id = u.id
         WHERE (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))
           AND qa.needs_manual_grading = 1 AND qa.status = 'Menunggu Koreksi Guru'
         ORDER BY qa.id DESC LIMIT 10`
      )
      .all(user.teacher_id, subId, subId);

    const ungradedLkpd = db
      .prepare(
        `SELECT ws.id, w.id as worksheet_id, w.title as worksheet_title, u.name as student_name, c.id as course_id, c.title as course_title, ws.submitted_at
         FROM worksheet_submissions ws
         JOIN worksheets w ON ws.worksheet_id = w.id
         JOIN learning_modules lm ON w.module_id = lm.id
         JOIN courses c ON lm.course_id = c.id
         JOIN students st ON ws.student_id = st.id
         JOIN users u ON st.user_id = u.id
         WHERE (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))
           AND ws.status = 'Dikumpulkan'
         ORDER BY ws.id DESC LIMIT 10`
      )
      .all(user.teacher_id, subId, subId);

    const publishedMaterials = (
      db
        .prepare(
          `SELECT COUNT(*) as cnt FROM learning_materials lmat
           JOIN learning_modules lm ON lmat.module_id = lm.id
           JOIN courses c ON lm.course_id = c.id
           WHERE (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))
             AND lmat.cms_status = 'Dipublikasikan'`
        )
        .get(user.teacher_id, subId, subId) as { cnt: number }
    ).cnt;

    res.json({
      role: user.role_code,
      moodleMode: moodle.mode,
      moodleStatus: moodle.connection_status,
      unreadNotifCount,
      announcements,
      summary: {
        assignedCourses: courses.length,
        pendingManualGrading: ungradedAttempts.length + ungradedLkpd.length,
        publishedMaterials,
      },
      courses,
      ungradedAttempts,
      ungradedLkpd,
    });
    return;
  }

  if (user.role_code === 'ORTU') {
    const child = db
      .prepare(
        `SELECT st.id as student_id, u.name, st.nisn, st.grade_level, st.religion, cl.name as class_name
         FROM students st
         JOIN users u ON st.user_id = u.id
         JOIN classes cl ON st.class_id = cl.id
         WHERE st.id = ?`
      )
      .get(user.parent_student_id) as Record<string, unknown> | undefined;

    const grades = child
      ? db
          .prepare(
            `SELECT g.*, c.title as course_title, s.name as subject_name
             FROM grades g
             JOIN courses c ON g.course_id = c.id
             JOIN subjects s ON c.subject_id = s.id
             WHERE g.student_id = ? AND g.is_published = 1`
          )
          .all(user.parent_student_id)
      : [];

    const progress = child
      ? db
          .prepare(
            `SELECT lp.*, lm.title as module_title, c.title as course_title
             FROM learning_progress lp
             JOIN learning_modules lm ON lp.module_id = lm.id
             JOIN courses c ON lp.course_id = c.id
             WHERE lp.student_id = ?`
          )
          .all(user.parent_student_id)
      : [];

    res.json({
      role: user.role_code,
      moodleMode: moodle.mode,
      moodleStatus: moodle.connection_status,
      unreadNotifCount,
      announcements,
      child,
      grades,
      progress,
    });
    return;
  }

  // ADMIN & KEPSEK
  const counts = {
    totalUsers: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
    totalStudents: (db.prepare('SELECT COUNT(*) as c FROM students').get() as { c: number }).c,
    totalTeachers: (db.prepare('SELECT COUNT(*) as c FROM teachers').get() as { c: number }).c,
    totalClasses: (db.prepare('SELECT COUNT(*) as c FROM classes').get() as { c: number }).c,
    totalSubjects: (db.prepare('SELECT COUNT(*) as c FROM subjects').get() as { c: number }).c,
    totalCourses: (db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number }).c,
    totalMaterials: (db.prepare('SELECT COUNT(*) as c FROM learning_materials').get() as { c: number }).c,
    totalQuestions: (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c,
  };

  const gradeDistribution = db
    .prepare(
      `SELECT c.grade_level, COUNT(DISTINCT c.id) as course_count,
              ROUND(COALESCE(AVG(g.final_score), 0), 1) as avg_score
       FROM courses c
       LEFT JOIN grades g ON g.course_id = c.id
       GROUP BY c.grade_level
       ORDER BY c.grade_level ASC`
    )
    .all();

  const recentLogs = db
    .prepare('SELECT id, user_email, action, resource, detail, created_at FROM audit_logs ORDER BY id DESC LIMIT 8')
    .all();

  res.json({
    role: user.role_code,
    moodleMode: moodle.mode,
    moodleStatus: moodle.connection_status,
    unreadNotifCount,
    announcements,
    summary: counts,
    gradeDistribution,
    recentLogs,
  });
});

// ---------- COURSES & LEARNING SPACE ----------
router.get('/courses', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const gradeFilter = req.query.grade ? Number(req.query.grade) : null;

  let query = `
    SELECT c.id, c.title, c.short_name, c.grade_level, c.description, c.moodle_course_id,
           s.id as subject_id, s.code as subject_code, s.name as subject_name, s.category, s.is_religion, s.religion_name,
           cl.id as class_id, cl.name as class_name,
           u.name as teacher_name,
           (SELECT COUNT(*) FROM learning_modules lm WHERE lm.course_id = c.id) as module_count
    FROM courses c
    JOIN subjects s ON c.subject_id = s.id
    JOIN classes cl ON c.class_id = cl.id
    JOIN teachers t ON c.teacher_id = t.id
    JOIN users u ON t.user_id = u.id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (user.role_code === 'SISWA') {
    query += ' AND c.grade_level = ? AND c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?)';
    params.push(user.grade_level, user.class_id, user.religion);
  } else if (user.role_code === 'GURU') {
    const subId = user.subject_id ?? null;
    query += ' AND (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))';
    params.push(user.teacher_id, subId, subId);
    if (user.religion_scope) {
      query += ' AND (s.is_religion = 0 OR s.religion_name = ?)';
      params.push(user.religion_scope);
    }
  } else if (user.role_code === 'ORTU' && user.parent_student_id) {
    const stu = db.prepare('SELECT grade_level, class_id, religion FROM students WHERE id = ?').get(user.parent_student_id) as {
      grade_level: number;
      class_id: number;
      religion: string;
    };
    query += ' AND c.grade_level = ? AND c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?)';
    params.push(stu.grade_level, stu.class_id, stu.religion);
  }

  if (gradeFilter && [7, 8, 9].includes(gradeFilter)) {
    query += ' AND c.grade_level = ?';
    params.push(gradeFilter);
  }

  query += ' ORDER BY c.grade_level ASC, cl.name ASC, s.id ASC';
  const rows = db.prepare(query).all(...params);
  res.json({ courses: rows });
});

router.get('/courses/:courseId', requireAuth, (req: AuthedRequest, res) => {
  const courseId = Number(req.params.courseId);
  if (!canUserAccessCourse(req.user!, courseId)) {
    res.status(403).json({ error: 'Akses ditolak: Anda tidak terdaftar atau tidak berwenang mengakses ruang belajar ini.' });
    return;
  }

  const course = db
    .prepare(
      `SELECT c.*, s.code as subject_code, s.name as subject_name, s.category, s.is_religion, s.religion_name,
              cl.name as class_name, u.name as teacher_name
       FROM courses c
       JOIN subjects s ON c.subject_id = s.id
       JOIN classes cl ON c.class_id = cl.id
       JOIN teachers t ON c.teacher_id = t.id
       JOIN users u ON t.user_id = u.id
       WHERE c.id = ?`
    )
    .get(courseId) as Record<string, unknown> | undefined;

  if (!course) {
    res.status(404).json({ error: 'Mata pelajaran tidak ditemukan.' });
    return;
  }

  const cp = db.prepare('SELECT * FROM learning_outcomes WHERE subject_id = ?').all(course.subject_id);
  const tps = db
    .prepare('SELECT * FROM learning_objectives WHERE subject_id = ? AND grade_level = ? ORDER BY semester_code, atp_order')
    .all(course.subject_id, course.grade_level);

  const isTeacherOrAdmin = req.user!.role_code === 'GURU' || req.user!.role_code === 'ADMIN' || req.user!.role_code === 'KEPSEK';
  const moduleFilter = isTeacherOrAdmin ? '' : " AND lm.status = 'Dipublikasikan'";

  const modules = db
    .prepare(`SELECT lm.* FROM learning_modules lm WHERE lm.course_id = ? ${moduleFilter} ORDER BY lm.semester_code ASC, lm.sort_order ASC`)
    .all(courseId) as Array<Record<string, unknown>>;

  const enrichedModules = modules.map((mod) => {
    const topics = db.prepare('SELECT * FROM topics WHERE module_id = ? ORDER BY sort_order ASC').all(mod.id);
    const materials = db
      .prepare(
        isTeacherOrAdmin
          ? 'SELECT * FROM learning_materials WHERE module_id = ? ORDER BY id ASC'
          : "SELECT * FROM learning_materials WHERE module_id = ? AND cms_status = 'Dipublikasikan' ORDER BY id ASC"
      )
      .all(mod.id);
    const videos = db.prepare('SELECT * FROM videos WHERE module_id = ?').all(mod.id);
    const worksheets = db.prepare('SELECT * FROM worksheets WHERE module_id = ?').all(mod.id);
    const projects = db.prepare('SELECT * FROM projects WHERE module_id = ?').all(mod.id);
    const quizzes = db
      .prepare(
        isTeacherOrAdmin
          ? 'SELECT id, title, assessment_kind, time_limit_minutes, max_attempts, is_active_exam, status FROM quizzes WHERE module_id = ?'
          : "SELECT id, title, assessment_kind, time_limit_minutes, max_attempts, is_active_exam, status FROM quizzes WHERE module_id = ? AND status = 'Dipublikasikan'"
      )
      .all(mod.id);

    let progress = null;
    if (req.user!.role_code === 'SISWA' && req.user!.student_id) {
      progress = db
        .prepare('SELECT * FROM learning_progress WHERE student_id = ? AND module_id = ?')
        .get(req.user!.student_id, mod.id);
    }

    return {
      ...mod,
      topics,
      materials,
      videos,
      worksheets,
      projects,
      quizzes,
      progress,
    };
  });

  res.json({ course, cp, tps, modules: enrichedModules });
});

// ---------- CMS: MODULES, MATERIALS, VIDEOS ----------
router.post('/modules', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const { course_id, semester_code, chapter_number, title, allocation_jp, prerequisite, cp_summary, tp_summary, graduate_profile, competencies } =
    req.body as Record<string, unknown>;

  const cid = Number(course_id);
  if (!canUserAccessCourse(req.user!, cid)) {
    res.status(403).json({ error: 'Tidak berwenang menambahkan bab pada kelas ini.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO learning_modules (course_id, semester_code, chapter_number, title, allocation_jp, prerequisite, cp_summary, tp_summary, graduate_profile, competencies, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Dipublikasikan', ?)`
    )
    .run(
      cid,
      String(semester_code || 'Ganjil'),
      Number(chapter_number || 1),
      String(title || 'Bab Baru'),
      Number(allocation_jp || 6),
      String(prerequisite || '-'),
      String(cp_summary || '-'),
      String(tp_summary || '-'),
      String(graduate_profile || 'Penalaran Kritis, Kreativitas'),
      String(competencies || 'Pemahaman dan Penerapan'),
      Number(chapter_number || 1)
    );

  logAudit(req.user, 'CREATE_MODULE', 'learning_modules', `Membuat bab "${title}" pada course #${cid}`);
  res.json({ id: Number(info.lastInsertRowid), ok: true });
});

router.post('/materials', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const body = req.body as Record<string, string | number>;
  const moduleId = Number(body.module_id);
  const mod = db.prepare('SELECT course_id FROM learning_modules WHERE id = ?').get(moduleId) as { course_id: number } | undefined;
  if (!mod || !canUserAccessCourse(req.user!, mod.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang menambah materi pada bab ini.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO learning_materials (
        module_id, title, intro, objectives, concept_map_json, core_content,
        submaterials_json, daily_examples, application_examples, case_study,
        summary, glossary_json, reflection_prompts, references_text,
        verification_status, cms_status, attachment_name, attachment_type, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      moduleId,
      String(body.title || 'Materi Baru'),
      String(body.intro || ''),
      String(body.objectives || ''),
      String(body.concept_map_json || '[]'),
      String(body.core_content || ''),
      String(body.submaterials_json || '[]'),
      String(body.daily_examples || ''),
      String(body.application_examples || ''),
      String(body.case_study || ''),
      String(body.summary || ''),
      String(body.glossary_json || '[]'),
      String(body.reflection_prompts || ''),
      String(body.references_text || 'Memerlukan Verifikasi Guru'),
      String(body.references_text ? 'Terverifikasi' : 'Memerlukan Verifikasi Guru'),
      String(body.cms_status || 'Draft'),
      body.attachment_name ? String(body.attachment_name) : null,
      body.attachment_type ? String(body.attachment_type) : null,
      req.user!.id
    );

  logAudit(req.user, 'CREATE_MATERIAL', 'learning_materials', `Menambahkan materi "${body.title}" (${body.cms_status || 'Draft'})`);
  res.json({ id: Number(info.lastInsertRowid), ok: true });
});

router.patch('/materials/:id/status', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const matId = Number(req.params.id);
  const { cms_status } = req.body as { cms_status: string };
  const allowed = ['Draft', 'Menunggu Review', 'Disetujui', 'Dipublikasikan', 'Diarsipkan'];
  if (!allowed.includes(cms_status)) {
    res.status(400).json({ error: 'Status CMS tidak valid.' });
    return;
  }

  const mat = db
    .prepare('SELECT lmat.id, lm.course_id FROM learning_materials lmat JOIN learning_modules lm ON lmat.module_id = lm.id WHERE lmat.id = ?')
    .get(matId) as { id: number; course_id: number } | undefined;

  if (!mat || !canUserAccessCourse(req.user!, mat.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang mengubah status materi ini.' });
    return;
  }

  db.prepare("UPDATE learning_materials SET cms_status = ?, updated_at = datetime('now') WHERE id = ?").run(cms_status, matId);
  logAudit(req.user, 'UPDATE_MATERIAL_STATUS', 'learning_materials', `Materi #${matId} diubah ke status ${cms_status}`);
  res.json({ ok: true, cms_status });
});

router.post('/videos', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const { module_id, title, video_type, source_provider, video_url, duration_minutes, description } = req.body as Record<string, unknown>;
  const moduleId = Number(module_id);
  const mod = db.prepare('SELECT course_id FROM learning_modules WHERE id = ?').get(moduleId) as { course_id: number } | undefined;
  if (!mod || !canUserAccessCourse(req.user!, mod.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang menambahkan video pada bab ini.' });
    return;
  }

  const urlStr = String(video_url || '').trim();
  if (urlStr && !/^https?:\/\//i.test(urlStr)) {
    res.status(400).json({ error: 'Tautan video harus diawali dengan http:// atau https://' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO videos (module_id, title, video_type, source_provider, video_url, duration_minutes, description, needs_teacher_upload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      moduleId,
      String(title || 'Video Pembelajaran'),
      String(video_type || 'Penjelasan Konsep'),
      String(source_provider || 'Unggahan Guru'),
      urlStr,
      Number(duration_minutes || 10),
      String(description || ''),
      urlStr ? 0 : 1
    );

  res.json({ id: Number(info.lastInsertRowid), ok: true });
});

router.post('/progress/mark', requireAuth, requireRole('SISWA'), (req: AuthedRequest, res) => {
  const { course_id, module_id, field } = req.body as { course_id: number; module_id: number; field: 'material_read' | 'video_watched' };
  const stuId = req.user!.student_id!;
  if (!canUserAccessCourse(req.user!, Number(course_id))) {
    res.status(403).json({ error: 'Akses ditolak.' });
    return;
  }

  const existing = db
    .prepare('SELECT * FROM learning_progress WHERE student_id = ? AND module_id = ?')
    .get(stuId, Number(module_id)) as {
      material_read: number;
      video_watched: number;
      lkpd_done: number;
      project_done: number;
      quiz_done: number;
    } | undefined;

  const mr = field === 'material_read' ? 1 : existing?.material_read ?? 0;
  const vw = field === 'video_watched' ? 1 : existing?.video_watched ?? 0;
  const ld = existing?.lkpd_done ?? 0;
  const pd = existing?.project_done ?? 0;
  const qd = existing?.quiz_done ?? 0;
  const pct = Math.min(100, (mr + vw + ld + pd + qd) * 20);

  db.prepare(
    `INSERT INTO learning_progress (student_id, course_id, module_id, material_read, video_watched, lkpd_done, project_done, quiz_done, completion_pct, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(student_id, module_id) DO UPDATE SET
       material_read = excluded.material_read,
       video_watched = excluded.video_watched,
       completion_pct = excluded.completion_pct,
       updated_at = datetime('now')`
  ).run(stuId, Number(course_id), Number(module_id), mr, vw, ld, pd, qd, pct);

  res.json({ ok: true, completion_pct: pct });
});

// ---------- LKPD & SUBMISSIONS ----------
router.get('/worksheets/:id', requireAuth, (req: AuthedRequest, res) => {
  const wid = Number(req.params.id);
  const ws = db
    .prepare(
      `SELECT w.*, lm.course_id, lm.title as module_title, lm.chapter_number, lm.semester_code,
              c.title as course_title, c.grade_level,
              s.code as subject_code, s.name as subject_name, s.category as subject_category
       FROM worksheets w
       JOIN learning_modules lm ON w.module_id = lm.id
       JOIN courses c ON lm.course_id = c.id
       JOIN subjects s ON c.subject_id = s.id
       WHERE w.id = ?`
    )
    .get(wid) as Record<string, unknown> | undefined;

  if (!ws || !canUserAccessCourse(req.user!, Number(ws.course_id))) {
    res.status(403).json({ error: 'LKPD tidak ditemukan atau akses ditolak.' });
    return;
  }

  let submission = null;
  let allSubmissions: unknown[] = [];

  if (req.user!.role_code === 'SISWA' && req.user!.student_id) {
    submission = db
      .prepare('SELECT * FROM worksheet_submissions WHERE worksheet_id = ? AND student_id = ?')
      .get(wid, req.user!.student_id);
  } else if (req.user!.role_code === 'GURU' || req.user!.role_code === 'ADMIN' || req.user!.role_code === 'KEPSEK') {
    allSubmissions = db
      .prepare(
        `SELECT ws.*, u.name as student_name, st.nisn
         FROM worksheet_submissions ws
         JOIN students st ON ws.student_id = st.id
         JOIN users u ON st.user_id = u.id
         WHERE ws.worksheet_id = ?
         ORDER BY ws.submitted_at DESC`
      )
      .all(wid);
  }

  res.json({ worksheet: ws, submission, allSubmissions });
});

router.post('/worksheets/:id/submit', requireAuth, requireRole('SISWA'), (req: AuthedRequest, res) => {
  const wid = Number(req.params.id);
  const ws = db
    .prepare('SELECT w.id, w.module_id, lm.course_id FROM worksheets w JOIN learning_modules lm ON w.module_id = lm.id WHERE w.id = ?')
    .get(wid) as { id: number; module_id: number; course_id: number } | undefined;

  if (!ws || !canUserAccessCourse(req.user!, ws.course_id)) {
    res.status(403).json({ error: 'Akses ditolak.' });
    return;
  }

  const { observation_data, analysis_answers, activity_result, conclusion, reflection } = req.body as {
    observation_data: unknown;
    analysis_answers: unknown;
    activity_result: string;
    conclusion: string;
    reflection: string;
  };

  db.prepare(
    `INSERT INTO worksheet_submissions (worksheet_id, student_id, observation_data_json, analysis_answers_json, activity_result, conclusion, reflection, status, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Dikumpulkan', datetime('now'))
     ON CONFLICT(worksheet_id, student_id) DO UPDATE SET
       observation_data_json = excluded.observation_data_json,
       analysis_answers_json = excluded.analysis_answers_json,
       activity_result = excluded.activity_result,
       conclusion = excluded.conclusion,
       reflection = excluded.reflection,
       status = 'Dikumpulkan',
       submitted_at = datetime('now')`
  ).run(
    wid,
    req.user!.student_id,
    JSON.stringify(observation_data || []),
    JSON.stringify(analysis_answers || []),
    String(activity_result || ''),
    String(conclusion || ''),
    String(reflection || '')
  );

  // Update learning progress
  const existing = db
    .prepare('SELECT * FROM learning_progress WHERE student_id = ? AND module_id = ?')
    .get(req.user!.student_id, ws.module_id) as { material_read: number; video_watched: number; project_done: number; quiz_done: number } | undefined;
  const pct = Math.min(100, ((existing?.material_read ?? 0) + (existing?.video_watched ?? 0) + 1 + (existing?.project_done ?? 0) + (existing?.quiz_done ?? 0)) * 20);
  db.prepare(
    `INSERT INTO learning_progress (student_id, course_id, module_id, lkpd_done, completion_pct, updated_at)
     VALUES (?, ?, ?, 1, ?, datetime('now'))
     ON CONFLICT(student_id, module_id) DO UPDATE SET lkpd_done = 1, completion_pct = ?, updated_at = datetime('now')`
  ).run(req.user!.student_id, ws.course_id, ws.module_id, pct, pct);

  logAudit(req.user, 'SUBMIT_LKPD', 'worksheet_submissions', `Siswa mengumpulkan LKPD #${wid}`);
  res.json({ ok: true });
});

router.post('/worksheets/submissions/:subId/grade', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const subId = Number(req.params.subId);
  const { score, teacher_feedback } = req.body as { score: number; teacher_feedback: string };

  const sub = db
    .prepare(
      `SELECT ws.id, ws.student_id, lm.course_id
       FROM worksheet_submissions ws
       JOIN worksheets w ON ws.worksheet_id = w.id
       JOIN learning_modules lm ON w.module_id = lm.id
       WHERE ws.id = ?`
    )
    .get(subId) as { id: number; student_id: number; course_id: number } | undefined;

  if (!sub || !canUserAccessCourse(req.user!, sub.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang menilai LKPD ini.' });
    return;
  }

  const numScore = Math.max(0, Math.min(100, Number(score)));
  db.prepare(
    "UPDATE worksheet_submissions SET score = ?, teacher_feedback = ?, status = 'Dinilai', graded_at = datetime('now') WHERE id = ?"
  ).run(numScore, String(teacher_feedback || ''), subId);

  recalculateStudentCourseGrade(sub.student_id, sub.course_id);
  logAudit(req.user, 'GRADE_LKPD', 'worksheet_submissions', `Menilai LKPD submission #${subId}: ${numScore}`);
  res.json({ ok: true });
});

// ---------- PROJECTS & SUBMISSIONS ----------
router.get('/projects/:id', requireAuth, (req: AuthedRequest, res) => {
  const pid = Number(req.params.id);
  const proj = db
    .prepare(
      `SELECT p.*, lm.course_id, lm.title as module_title, c.title as course_title
       FROM projects p
       JOIN learning_modules lm ON p.module_id = lm.id
       JOIN courses c ON lm.course_id = c.id
       WHERE p.id = ?`
    )
    .get(pid) as Record<string, unknown> | undefined;

  if (!proj || !canUserAccessCourse(req.user!, Number(proj.course_id))) {
    res.status(403).json({ error: 'Proyek tidak ditemukan atau akses ditolak.' });
    return;
  }

  let submission = null;
  let allSubmissions: unknown[] = [];

  if (req.user!.role_code === 'SISWA' && req.user!.student_id) {
    submission = db
      .prepare('SELECT * FROM project_submissions WHERE project_id = ? AND student_id = ?')
      .get(pid, req.user!.student_id);
  } else if (req.user!.role_code === 'GURU' || req.user!.role_code === 'ADMIN' || req.user!.role_code === 'KEPSEK') {
    allSubmissions = db
      .prepare(
        `SELECT ps.*, u.name as student_name, st.nisn
         FROM project_submissions ps
         JOIN students st ON ps.student_id = st.id
         JOIN users u ON st.user_id = u.id
         WHERE ps.project_id = ?
         ORDER BY ps.submitted_at DESC`
      )
      .all(pid);
  }

  res.json({ project: proj, submission, allSubmissions });
});

router.post('/projects/:id/submit', requireAuth, requireRole('SISWA'), (req: AuthedRequest, res) => {
  const pid = Number(req.params.id);
  const proj = db
    .prepare('SELECT p.id, p.module_id, lm.course_id FROM projects p JOIN learning_modules lm ON p.module_id = lm.id WHERE p.id = ?')
    .get(pid) as { id: number; module_id: number; course_id: number } | undefined;

  if (!proj || !canUserAccessCourse(req.user!, proj.course_id)) {
    res.status(403).json({ error: 'Akses ditolak.' });
    return;
  }

  const { product_title, product_summary, documentation_notes, presentation_link, reflection } = req.body as Record<string, string>;

  db.prepare(
    `INSERT INTO project_submissions (project_id, student_id, product_title, product_summary, documentation_notes, presentation_link, reflection, status, submitted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Dikumpulkan', datetime('now'))
     ON CONFLICT(project_id, student_id) DO UPDATE SET
       product_title = excluded.product_title,
       product_summary = excluded.product_summary,
       documentation_notes = excluded.documentation_notes,
       presentation_link = excluded.presentation_link,
       reflection = excluded.reflection,
       status = 'Dikumpulkan',
       submitted_at = datetime('now')`
  ).run(
    pid,
    req.user!.student_id,
    String(product_title || 'Karya Proyek'),
    String(product_summary || ''),
    String(documentation_notes || ''),
    String(presentation_link || ''),
    String(reflection || '')
  );

  const existing = db
    .prepare('SELECT * FROM learning_progress WHERE student_id = ? AND module_id = ?')
    .get(req.user!.student_id, proj.module_id) as { material_read: number; video_watched: number; lkpd_done: number; quiz_done: number } | undefined;
  const pct = Math.min(100, ((existing?.material_read ?? 0) + (existing?.video_watched ?? 0) + (existing?.lkpd_done ?? 0) + 1 + (existing?.quiz_done ?? 0)) * 20);
  db.prepare(
    `INSERT INTO learning_progress (student_id, course_id, module_id, project_done, completion_pct, updated_at)
     VALUES (?, ?, ?, 1, ?, datetime('now'))
     ON CONFLICT(student_id, module_id) DO UPDATE SET project_done = 1, completion_pct = ?, updated_at = datetime('now')`
  ).run(req.user!.student_id, proj.course_id, proj.module_id, pct, pct);

  res.json({ ok: true });
});

router.post('/projects/submissions/:subId/grade', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const subId = Number(req.params.subId);
  const { score, teacher_feedback } = req.body as { score: number; teacher_feedback: string };

  const sub = db
    .prepare(
      `SELECT ps.id, ps.student_id, lm.course_id
       FROM project_submissions ps
       JOIN projects p ON ps.project_id = p.id
       JOIN learning_modules lm ON p.module_id = lm.id
       WHERE ps.id = ?`
    )
    .get(subId) as { id: number; student_id: number; course_id: number } | undefined;

  if (!sub || !canUserAccessCourse(req.user!, sub.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang menilai proyek ini.' });
    return;
  }

  const numScore = Math.max(0, Math.min(100, Number(score)));
  db.prepare(
    "UPDATE project_submissions SET score = ?, teacher_feedback = ?, status = 'Dinilai', graded_at = datetime('now') WHERE id = ?"
  ).run(numScore, String(teacher_feedback || ''), subId);

  recalculateStudentCourseGrade(sub.student_id, sub.course_id);
  res.json({ ok: true });
});

// ---------- QUESTION BANK + MOODLE XML / GIFT ----------
router.get('/question-banks', requireAuth, requireRole('ADMIN', 'GURU', 'KEPSEK'), (req: AuthedRequest, res) => {
  const gradeFilter = req.query.grade ? Number(req.query.grade) : null;
  const subjectFilter = req.query.subjectId ? Number(req.query.subjectId) : null;

  let sql = `
    SELECT qb.*, s.name as subject_name, s.code as subject_code,
           (SELECT COUNT(*) FROM questions q WHERE q.bank_id = qb.id) as question_count
    FROM question_banks qb
    JOIN subjects s ON qb.subject_id = s.id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (gradeFilter) {
    sql += ' AND qb.grade_level = ?';
    params.push(gradeFilter);
  }
  if (subjectFilter) {
    sql += ' AND qb.subject_id = ?';
    params.push(subjectFilter);
  }
  if (req.user!.role_code === 'GURU' && req.user!.religion_scope) {
    sql += ' AND (s.is_religion = 0 OR s.religion_name = ?)';
    params.push(req.user!.religion_scope);
  }
  if (req.user!.role_code === 'GURU' && req.user!.subject_id) {
    sql += ' AND qb.subject_id = ?';
    params.push(req.user!.subject_id);
  }
  sql += ' ORDER BY qb.grade_level ASC, s.name ASC';
  const banks = db.prepare(sql).all(...params);
  res.json({ banks });
});

router.get('/question-banks/:bankId/questions', requireAuth, requireRole('ADMIN', 'GURU', 'KEPSEK'), (req, res) => {
  const bankId = Number(req.params.bankId);
  const questions = db.prepare('SELECT * FROM questions WHERE bank_id = ? ORDER BY id DESC').all(bankId);
  res.json({ questions });
});

router.post('/questions', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const body = req.body as Record<string, unknown>;
  const info = db
    .prepare(
      `INSERT INTO questions (bank_id, module_id, tp_code, question_type, difficulty, competency, indicator, prompt, options_json, answer_key_json, explanation, year_created)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2026)`
    )
    .run(
      Number(body.bank_id),
      body.module_id ? Number(body.module_id) : null,
      String(body.tp_code || 'TP.1'),
      String(body.question_type || 'PG'),
      String(body.difficulty || 'Sedang'),
      String(body.competency || 'Pemahaman & Penalaran'),
      String(body.indicator || 'Menentukan konsep yang tepat'),
      String(body.prompt || ''),
      JSON.stringify(body.options || []),
      JSON.stringify(body.answer_key ?? ''),
      String(body.explanation || '')
    );

  logAudit(req.user, 'CREATE_QUESTION', 'questions', `Menambah soal tipe ${body.question_type} pada bank #${body.bank_id}`);
  res.json({ id: Number(info.lastInsertRowid), ok: true });
});

router.delete('/questions/:id', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const qid = Number(req.params.id);
  db.prepare('DELETE FROM questions WHERE id = ?').run(qid);
  logAudit(req.user, 'DELETE_QUESTION', 'questions', `Menghapus soal #${qid}`);
  res.json({ ok: true });
});

router.get('/question-banks/:bankId/export', requireAuth, requireRole('ADMIN', 'GURU'), (req, res) => {
  const bankId = Number(req.params.bankId);
  const format = String(req.query.format || 'xml').toLowerCase();
  const questions = db
    .prepare('SELECT id, question_type, prompt, options_json, answer_key_json, explanation, tp_code, difficulty FROM questions WHERE bank_id = ?')
    .all(bankId) as Array<{
      id: number;
      question_type: string;
      prompt: string;
      options_json: string;
      answer_key_json: string;
      explanation: string;
      tp_code: string;
      difficulty: string;
    }>;

  if (format === 'gift') {
    const gift = exportQuestionsToGift(questions);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bank_soal_${bankId}.gift.txt"`);
    res.send(gift);
    return;
  }

  const xml = exportQuestionsToMoodleXml(questions);
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="bank_soal_${bankId}_moodle.xml"`);
  res.send(xml);
});

router.post('/question-banks/:bankId/import', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const bankId = Number(req.params.bankId);
  const { giftText } = req.body as { giftText?: string };
  if (!giftText || !giftText.trim()) {
    res.status(400).json({ error: 'Konten format GIFT wajib diisi.' });
    return;
  }
  const parsed = parseGiftQuestions(giftText);
  if (parsed.length === 0) {
    res.status(400).json({ error: 'Tidak ada soal valid yang dapat diparsing dari format GIFT.' });
    return;
  }
  const ins = db.prepare(
    `INSERT INTO questions (bank_id, tp_code, question_type, difficulty, competency, indicator, prompt, options_json, answer_key_json, explanation, year_created)
     VALUES (?, 'IMPORT', ?, 'Sedang', 'Impor Moodle GIFT', 'Butir soal impor', ?, ?, ?, ?, 2026)`
  );
  for (const q of parsed) {
    ins.run(bankId, q.question_type, q.prompt, JSON.stringify(q.options), JSON.stringify(q.answer_key), q.explanation);
  }
  logAudit(req.user, 'IMPORT_GIFT', 'questions', `Mengimpor ${parsed.length} soal GIFT ke bank #${bankId}`);
  res.json({ importedCount: parsed.length, ok: true });
});

// ---------- QUIZZES & ASSESSMENTS ----------
router.get('/quizzes/:id', requireAuth, (req: AuthedRequest, res) => {
  const qid = Number(req.params.id);
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(qid) as {
    id: number;
    course_id: number;
    module_id: number | null;
    title: string;
    assessment_kind: string;
    description: string;
    blueprint_json: string;
    time_limit_minutes: number;
    max_attempts: number;
    shuffle_questions: number;
    shuffle_options: number;
    is_active_exam: number;
    question_ids_json: string;
  } | undefined;

  if (!quiz || !canUserAccessCourse(req.user!, quiz.course_id)) {
    res.status(403).json({ error: 'Kuis tidak ditemukan atau akses ditolak.' });
    return;
  }

  const qIds = JSON.parse(quiz.question_ids_json || '[]') as number[];
  const placeholders = qIds.map(() => '?').join(',');
  const rawQuestions =
    qIds.length > 0
      ? (db.prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`).all(...qIds) as Array<Record<string, unknown>>)
      : [];

  const isStudent = req.user!.role_code === 'SISWA';
  const questions = rawQuestions.map((q) => {
    if (isStudent) {
      return {
        id: q.id,
        question_type: q.question_type,
        difficulty: q.difficulty,
        competency: q.competency,
        indicator: q.indicator,
        prompt: q.prompt,
        options_json: q.options_json,
      };
    }
    return q;
  });

  let attempts: unknown[] = [];
  if (isStudent && req.user!.student_id) {
    attempts = db
      .prepare('SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ? ORDER BY attempt_number DESC')
      .all(qid, req.user!.student_id);
  } else {
    attempts = db
      .prepare(
        `SELECT qa.*, u.name as student_name, st.nisn
         FROM quiz_attempts qa
         JOIN students st ON qa.student_id = st.id
         JOIN users u ON st.user_id = u.id
         WHERE qa.quiz_id = ?
         ORDER BY qa.id DESC`
      )
      .all(qid);
  }

  res.json({ quiz, questions, attempts });
});

router.post('/quizzes/:id/submit', requireAuth, requireRole('SISWA'), (req: AuthedRequest, res) => {
  const qid = Number(req.params.id);
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(qid) as {
    id: number;
    course_id: number;
    module_id: number | null;
    max_attempts: number;
    question_ids_json: string;
  } | undefined;

  if (!quiz || !canUserAccessCourse(req.user!, quiz.course_id)) {
    res.status(403).json({ error: 'Akses ditolak.' });
    return;
  }

  const stuId = req.user!.student_id!;
  const attemptCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?').get(qid, stuId) as { cnt: number }
  ).cnt;

  if (attemptCount >= quiz.max_attempts) {
    res.status(400).json({ error: `Batas percobaan maksimal (${quiz.max_attempts}x) telah tercapai.` });
    return;
  }

  const { answers } = req.body as { answers: Record<string, unknown> };
  const qIds = JSON.parse(quiz.question_ids_json || '[]') as number[];
  const placeholders = qIds.map(() => '?').join(',');
  const questions =
    qIds.length > 0
      ? (db.prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`).all(...qIds) as Array<{
          id: number;
          question_type: string;
          answer_key_json: string;
          explanation: string;
        }>)
      : [];

  let autoCount = 0;
  let autoCorrect = 0;
  let hasEssay = false;
  const feedbackItems: Array<{ questionId: number; correct: boolean | null; explanation: string; key: unknown }> = [];

  for (const q of questions) {
    const userAns = answers?.[String(q.id)];
    const key = JSON.parse(q.answer_key_json || '""');

    if (q.question_type === 'URAIAN') {
      hasEssay = true;
      feedbackItems.push({ questionId: q.id, correct: null, explanation: q.explanation, key: 'Dinilai manual oleh guru' });
      continue;
    }

    autoCount += 1;
    let isCorrect = false;
    if (q.question_type === 'PG' || q.question_type === 'BENAR_SALAH') {
      isCorrect = String(userAns || '').trim().toLowerCase() === String(key || '').trim().toLowerCase();
    } else if (q.question_type === 'ISIAN_SINGKAT') {
      isCorrect = String(userAns || '').trim().toLowerCase() === String(key || '').trim().toLowerCase();
    } else if (q.question_type === 'PG_KOMPLEKS') {
      const expected = Array.isArray(key) ? [...key].map(String).sort() : [];
      const actual = Array.isArray(userAns) ? [...userAns].map(String).sort() : [];
      isCorrect = expected.length === actual.length && expected.every((v, i) => v === actual[i]);
    } else if (q.question_type === 'MENJODOHKAN') {
      const expObj = (key || {}) as Record<string, string>;
      const actObj = (userAns || {}) as Record<string, string>;
      const keys = Object.keys(expObj);
      isCorrect = keys.length > 0 && keys.every((k) => actObj[k] === expObj[k]);
    }

    if (isCorrect) autoCorrect += 1;
    feedbackItems.push({ questionId: q.id, correct: isCorrect, explanation: q.explanation, key });
  }

  const autoScore = autoCount > 0 ? Math.round((autoCorrect / autoCount) * 100) : 0;
  const status = hasEssay ? 'Menunggu Koreksi Guru' : 'Selesai';
  const totalScore = hasEssay ? autoScore : autoScore;

  const info = db
    .prepare(
      `INSERT INTO quiz_attempts (quiz_id, student_id, attempt_number, answers_json, auto_score, total_score, needs_manual_grading, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
    .run(qid, stuId, attemptCount + 1, JSON.stringify(answers || {}), autoScore, totalScore, hasEssay ? 1 : 0, status);

  if (quiz.module_id) {
    const existing = db
      .prepare('SELECT * FROM learning_progress WHERE student_id = ? AND module_id = ?')
      .get(stuId, quiz.module_id) as { material_read: number; video_watched: number; lkpd_done: number; project_done: number } | undefined;
    const pct = Math.min(100, ((existing?.material_read ?? 0) + (existing?.video_watched ?? 0) + (existing?.lkpd_done ?? 0) + (existing?.project_done ?? 0) + 1) * 20);
    db.prepare(
      `INSERT INTO learning_progress (student_id, course_id, module_id, quiz_done, completion_pct, updated_at)
       VALUES (?, ?, ?, 1, ?, datetime('now'))
       ON CONFLICT(student_id, module_id) DO UPDATE SET quiz_done = 1, completion_pct = ?, updated_at = datetime('now')`
    ).run(stuId, quiz.course_id, quiz.module_id, pct, pct);
  }

  if (!hasEssay) {
    recalculateStudentCourseGrade(stuId, quiz.course_id);
  }

  res.json({
    attemptId: Number(info.lastInsertRowid),
    autoScore,
    status,
    hasEssay,
    feedbackItems,
  });
});

router.post('/quiz-attempts/:attemptId/grade', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const attemptId = Number(req.params.attemptId);
  const { manual_score, teacher_feedback } = req.body as { manual_score: number; teacher_feedback: string };

  const attempt = db
    .prepare(
      `SELECT qa.*, q.course_id FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       WHERE qa.id = ?`
    )
    .get(attemptId) as { id: number; student_id: number; course_id: number; auto_score: number } | undefined;

  if (!attempt || !canUserAccessCourse(req.user!, attempt.course_id)) {
    res.status(403).json({ error: 'Tidak berwenang mengoreksi hasil asesmen ini.' });
    return;
  }

  const mScore = Math.max(0, Math.min(100, Number(manual_score)));
  const finalQuizScore = Math.round(attempt.auto_score * 0.7 + mScore * 0.3);

  db.prepare(
    "UPDATE quiz_attempts SET manual_score = ?, total_score = ?, teacher_feedback = ?, needs_manual_grading = 0, status = 'Selesai' WHERE id = ?"
  ).run(mScore, finalQuizScore, String(teacher_feedback || ''), attemptId);

  recalculateStudentCourseGrade(attempt.student_id, attempt.course_id);
  logAudit(req.user, 'GRADE_QUIZ_ESSAY', 'quiz_attempts', `Koreksi uraian attempt #${attemptId}: ${finalQuizScore}`);
  res.json({ ok: true, total_score: finalQuizScore });
});

// ---------- GRADES, ANALYTICS & GRADING POLICIES ----------
router.get('/grades', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const policy = db.prepare('SELECT * FROM grading_policies LIMIT 1').get();

  if (user.role_code === 'SISWA') {
    const grades = db
      .prepare(
        `SELECT g.*, c.title as course_title, s.name as subject_name, s.code as subject_code
         FROM grades g
         JOIN courses c ON g.course_id = c.id
         JOIN subjects s ON c.subject_id = s.id
         WHERE g.student_id = ? AND g.is_published = 1
         ORDER BY s.id ASC`
      )
      .all(user.student_id);
    res.json({ policy, grades });
    return;
  }

  if (user.role_code === 'ORTU') {
    const grades = db
      .prepare(
        `SELECT g.*, c.title as course_title, s.name as subject_name
         FROM grades g
         JOIN courses c ON g.course_id = c.id
         JOIN subjects s ON c.subject_id = s.id
         WHERE g.student_id = ? AND g.is_published = 1`
      )
      .all(user.parent_student_id);
    res.json({ policy, grades });
    return;
  }

  const courseId = req.query.courseId ? Number(req.query.courseId) : null;
  let sql = `
    SELECT g.*, u.name as student_name, st.nisn, cl.name as class_name, c.title as course_title, s.name as subject_name
    FROM grades g
    JOIN students st ON g.student_id = st.id
    JOIN users u ON st.user_id = u.id
    JOIN classes cl ON st.class_id = cl.id
    JOIN courses c ON g.course_id = c.id
    JOIN subjects s ON c.subject_id = s.id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (user.role_code === 'GURU') {
    const subId = user.subject_id ?? null;
    sql += ' AND (c.teacher_id = ? OR (? IS NOT NULL AND c.subject_id = ?))';
    params.push(user.teacher_id, subId, subId);
  }
  if (courseId) {
    sql += ' AND g.course_id = ?';
    params.push(courseId);
  }
  sql += ' ORDER BY c.grade_level ASC, u.name ASC';

  const grades = db.prepare(sql).all(...params);
  res.json({ policy, grades });
});

router.put('/grading-policy', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { school_name, kktp_threshold, weight_formative, weight_lkpd, weight_project, weight_summative, allow_parent_view } =
    req.body as Record<string, unknown>;

  db.prepare(
    `UPDATE grading_policies SET
       school_name = ?, kktp_threshold = ?, weight_formative = ?, weight_lkpd = ?,
       weight_project = ?, weight_summative = ?, allow_parent_view = ?, updated_at = datetime('now')
     WHERE id = 1`
  ).run(
    String(school_name || 'UPT SMPN 2 Gandusari'),
    Number(kktp_threshold ?? 75),
    Number(weight_formative ?? 25),
    Number(weight_lkpd ?? 20),
    Number(weight_project ?? 25),
    Number(weight_summative ?? 30),
    allow_parent_view ? 1 : 0
  );

  logAudit(req.user, 'UPDATE_GRADING_POLICY', 'grading_policies', 'Memperbarui kebijakan bobot nilai dan KKTP sekolah.');
  res.json({ ok: true });
});

// ---------- RESEARCH & CURRICULUM CENTER ----------
router.get('/curriculum', requireAuth, (req, res) => {
  const grade = req.query.grade ? Number(req.query.grade) : null;
  const documents = db.prepare('SELECT * FROM curriculum_documents ORDER BY publish_year DESC, id ASC').all();
  const outcomes = db
    .prepare(
      `SELECT lo.*, s.name as subject_name, s.code as subject_code, s.grade_restriction, cd.document_number
       FROM learning_outcomes lo
       JOIN subjects s ON lo.subject_id = s.id
       LEFT JOIN curriculum_documents cd ON lo.curriculum_doc_id = cd.id
       ORDER BY s.id ASC`
    )
    .all();

  let objSql = `
    SELECT obj.*, s.name as subject_name, s.code as subject_code
    FROM learning_objectives obj
    JOIN subjects s ON obj.subject_id = s.id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (grade) {
    objSql += ' AND obj.grade_level = ?';
    params.push(grade);
  }
  objSql += ' ORDER BY obj.grade_level ASC, s.id ASC, obj.semester_code ASC, obj.atp_order ASC';
  const objectives = db.prepare(objSql).all(...params);

  const references = db
    .prepare(
      `SELECT r.*, s.name as subject_name
       FROM references_list r
       LEFT JOIN subjects s ON r.subject_id = s.id
       ORDER BY r.publish_year DESC, r.id ASC`
    )
    .all();

  res.json({ documents, outcomes, objectives, references });
});

router.post('/curriculum/references', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const { subject_id, grade_level, title, author_or_publisher, ref_type, publish_year, source_url, verification_status } =
    req.body as Record<string, unknown>;

  if (!title || !author_or_publisher) {
    res.status(400).json({ error: 'Judul dan penerbit/penulis referensi wajib diisi.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO references_list (subject_id, grade_level, title, author_or_publisher, ref_type, publish_year, source_url, verification_status, last_updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, date('now'))`
    )
    .run(
      subject_id ? Number(subject_id) : null,
      grade_level ? Number(grade_level) : null,
      String(title),
      String(author_or_publisher),
      String(ref_type || 'Referensi Pendukung'),
      Number(publish_year || 2026),
      String(source_url || ''),
      String(verification_status || 'Memerlukan Verifikasi Guru')
    );

  res.json({ id: Number(info.lastInsertRowid), ok: true });
});

// ---------- MOODLE INTEGRATION ----------
router.get('/moodle/config', requireAuth, requireRole('ADMIN', 'KEPSEK', 'GURU'), (_req, res) => {
  const config = getPublicMoodleConfig();
  const logs = db.prepare('SELECT * FROM moodle_sync_logs ORDER BY id DESC LIMIT 20').all();
  res.json({ config, logs });
});

router.put('/moodle/config', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { base_url, ws_endpoint, service_name, api_token } = req.body as {
    base_url?: string;
    ws_endpoint?: string;
    service_name?: string;
    api_token?: string;
  };

  const urlCheck = validateMoodleBaseUrl(base_url || '');
  if (!urlCheck.valid) {
    res.status(400).json({ error: urlCheck.error });
    return;
  }

  const existing = db.prepare('SELECT encrypted_token FROM moodle_config WHERE id = 1').get() as { encrypted_token: string } | undefined;
  const nextToken = api_token && api_token.trim().length > 0 ? api_token.trim() : existing?.encrypted_token || '';
  const hasConfig = Boolean(urlCheck.normalized && nextToken);

  db.prepare(
    `UPDATE moodle_config SET
       base_url = ?, ws_endpoint = ?, service_name = ?, encrypted_token = ?,
       mode = ?, connection_status = ?, updated_at = datetime('now')
     WHERE id = 1`
  ).run(
    urlCheck.normalized || '',
    String(ws_endpoint || '/webservice/rest/server.php'),
    String(service_name || 'smp_lms_webservice'),
    nextToken,
    hasConfig ? 'MOODLE_LIVE' : 'DEMO_MODE',
    hasConfig ? 'Terkonfigurasi (Belum Diuji)' : 'Belum Terhubung (Mode Demonstrasi)'
  );

  logAudit(req.user, 'UPDATE_MOODLE_CONFIG', 'moodle_config', 'Konfigurasi Moodle REST API diperbarui oleh administrator.');
  res.json({ config: getPublicMoodleConfig(), ok: true });
});

router.post('/moodle/test', requireAuth, requireRole('ADMIN'), async (req: AuthedRequest, res) => {
  const result = await testMoodleConnection();
  logAudit(req.user, 'TEST_MOODLE_CONNECTION', 'moodle_config', result.status);
  res.json({ ...result, config: getPublicMoodleConfig() });
});

router.post('/moodle/sync', requireAuth, requireRole('ADMIN'), async (req: AuthedRequest, res) => {
  const { scope } = req.body as { scope: 'courses' | 'users' | 'grades' };
  const cfg = getPublicMoodleConfig();

  if (!cfg.base_url || !cfg.has_token) {
    const localCount =
      scope === 'courses'
        ? (db.prepare('SELECT COUNT(*) as c FROM courses').get() as { c: number }).c
        : scope === 'users'
        ? (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c
        : (db.prepare('SELECT COUNT(*) as c FROM grades').get() as { c: number }).c;

    db.prepare(
      'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
    ).run(
      `DEMO_VERIFY_${scope.toUpperCase()}`,
      'DEMO_MODE',
      localCount,
      `Mode Demonstrasi: ${localCount} entitas ${scope} terverifikasi siap disinkronkan saat server Moodle diaktifkan.`
    );
    res.json({
      mode: 'DEMO_MODE',
      message: `Mode Demonstrasi: Tidak terhubung ke server Moodle eksternal. ${localCount} data ${scope} siap pada antrean sinkronisasi lokal.`,
    });
    return;
  }

  const wsFn =
    scope === 'courses'
      ? 'core_course_get_courses'
      : scope === 'users'
      ? 'core_user_get_users'
      : 'gradereport_user_get_grade_items';

  const result = await callMoodleRestApi(wsFn);
  if (!result.ok) {
    db.prepare(
      'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
    ).run(wsFn, 'FAILED', 0, result.error || 'Gagal sinkronisasi');
    res.status(502).json({ error: result.error });
    return;
  }

  const count = Array.isArray(result.data) ? result.data.length : 1;
  db.prepare("UPDATE moodle_config SET last_sync_at = datetime('now') WHERE id = 1").run();
  db.prepare(
    'INSERT INTO moodle_sync_logs (sync_type, status, records_processed, message) VALUES (?, ?, ?, ?)'
  ).run(wsFn, 'SUCCESS', count, `Berhasil memanggil ${wsFn} (${count} rekaman).`);

  logAudit(req.user, 'MOODLE_SYNC', 'moodle_sync_logs', `Sinkronisasi ${wsFn}: ${count} rekaman`);
  res.json({ mode: 'MOODLE_LIVE', recordsProcessed: count, data: result.data });
});

// ---------- AI LEARNING ASSISTANT & AUTHORING DRAFTS ----------
router.post('/ai/student-assist', requireAuth, async (req: AuthedRequest, res) => {
  const { course_id, module_id, mode, question } = req.body as {
    course_id: number;
    module_id: number;
    mode: 'penjelasan' | 'rangkuman' | 'latihan' | 'pembahasan' | 'remedial' | 'pengayaan';
    question: string;
  };

  if (!canUserAccessCourse(req.user!, Number(course_id))) {
    res.status(403).json({ error: 'Akses ditolak untuk mata pelajaran ini.' });
    return;
  }

  const course = db
    .prepare('SELECT c.title, c.grade_level, s.name as subject_name FROM courses c JOIN subjects s ON c.subject_id = s.id WHERE c.id = ?')
    .get(Number(course_id)) as { title: string; grade_level: number; subject_name: string } | undefined;

  const mod = db
    .prepare('SELECT title, tp_summary FROM learning_modules WHERE id = ?')
    .get(Number(module_id)) as { title: string; tp_summary: string } | undefined;

  const mats = db
    .prepare("SELECT core_content, summary, daily_examples FROM learning_materials WHERE module_id = ? AND cms_status = 'Dipublikasikan'")
    .all(Number(module_id)) as Array<{ core_content: string; summary: string; daily_examples: string }>;

  const activeExamCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM quizzes WHERE course_id = ? AND is_active_exam = 1').get(Number(course_id)) as { cnt: number }
  ).cnt;

  const approvedContext = mats
    .map((m) => `${m.core_content}\n${m.daily_examples}\n${m.summary}`)
    .join('\n\n') || mod?.tp_summary || '';

  try {
    const reply = await askStudentLearningAssistant({
      studentName: req.user!.name,
      gradeLevel: course?.grade_level || req.user!.grade_level || 7,
      subjectName: course?.subject_name || 'Mata Pelajaran SMP',
      chapterTitle: mod?.title || 'Bab Pembelajaran',
      approvedContext,
      mode: mode || 'penjelasan',
      userQuestion: String(question || 'Jelaskan inti materi bab ini'),
      hasActiveExam: activeExamCount > 0,
    });
    res.json({ reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Layanan AI tidak tersedia saat ini.';
    res.status(502).json({ error: msg });
  }
});

router.post('/ai/teacher-draft', requireAuth, requireRole('ADMIN', 'GURU'), async (req: AuthedRequest, res) => {
  const { course_id, module_id, draft_type, topic } = req.body as {
    course_id: number;
    module_id?: number;
    draft_type: 'Materi' | 'LKPD' | 'Soal' | 'Rubrik' | 'Riset';
    topic: string;
  };

  const course = db
    .prepare('SELECT c.id, c.grade_level, s.id as subject_id, s.name as subject_name FROM courses c JOIN subjects s ON c.subject_id = s.id WHERE c.id = ?')
    .get(Number(course_id)) as { id: number; grade_level: number; subject_id: number; subject_name: string } | undefined;

  if (!course || !canUserAccessCourse(req.user!, course.id)) {
    res.status(403).json({ error: 'Tidak berwenang membuat draf untuk kelas ini.' });
    return;
  }

  const cp = db.prepare('SELECT cp_text FROM learning_outcomes WHERE subject_id = ? LIMIT 1').get(course.subject_id) as { cp_text: string } | undefined;

  try {
    const draft = await generateTeacherDraft({
      draftType: draft_type,
      subjectName: course.subject_name,
      gradeLevel: course.grade_level,
      semester: 'Ganjil',
      topic: String(topic || course.subject_name),
      cpReference: cp?.cp_text || 'Capaian Pembelajaran Fase D Kurikulum Nasional',
    });

    const info = db
      .prepare(
        "INSERT INTO ai_drafts (course_id, module_id, draft_type, title, content_json, review_status, created_by) VALUES (?, ?, ?, ?, ?, 'Menunggu Review Guru', ?)"
      )
      .run(course.id, module_id || null, draft_type, String(draft.title || `Draf ${draft_type}: ${topic}`), JSON.stringify(draft), req.user!.id);

    logAudit(req.user, 'AI_DRAFT_CREATED', 'ai_drafts', `Membuat draf AI ${draft_type} untuk ${course.subject_name}`);
    res.json({ id: Number(info.lastInsertRowid), draft, review_status: 'Menunggu Review Guru' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menghasilkan draf AI.';
    res.status(502).json({ error: msg });
  }
});

router.get('/ai/drafts', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const drafts = db
    .prepare(
      `SELECT ad.*, c.title as course_title, u.name as creator_name
       FROM ai_drafts ad
       LEFT JOIN courses c ON ad.course_id = c.id
       JOIN users u ON ad.created_by = u.id
       ORDER BY ad.id DESC LIMIT 30`
    )
    .all();
  res.json({ drafts });
});

router.patch('/ai/drafts/:id', requireAuth, requireRole('ADMIN', 'GURU'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const { review_status } = req.body as { review_status: 'Disetujui' | 'Ditolak' | 'Dipublikasikan' };
  db.prepare('UPDATE ai_drafts SET review_status = ?, reviewed_by = ? WHERE id = ?').run(review_status, req.user!.id, id);
  logAudit(req.user, 'REVIEW_AI_DRAFT', 'ai_drafts', `Draf AI #${id} diubah ke status ${review_status}`);
  res.json({ ok: true });
});

function provisionCoursesForClass(classId: number, className: string, gradeLevel: number, academicYearId: number): number {
  const existingCount = (db.prepare('SELECT COUNT(*) as cnt FROM courses WHERE class_id = ?').get(classId) as { cnt: number }).cnt;
  if (existingCount > 0) return 0;

  const fallbackTeacher = db.prepare('SELECT id FROM teachers ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
  if (!fallbackTeacher) return 0;

  const subjects = db.prepare('SELECT * FROM subjects ORDER BY id ASC').all() as Array<{
    id: number;
    code: string;
    name: string;
    grade_restriction: string;
    description: string;
  }>;

  const roman = gradeLevel === 7 ? 'VII' : gradeLevel === 8 ? 'VIII' : 'IX';
  let createdCourses = 0;

  for (const subj of subjects) {
    const allowedGrades = subj.grade_restriction.split(',').map((s) => Number(s.trim()));
    if (!allowedGrades.includes(gradeLevel)) continue;

    // Prefer dedicated Subject Admin teacher if provisioned, otherwise reuse template course teacher
    const subjectTeacher = db
      .prepare('SELECT id FROM teachers WHERE subject_id = ? ORDER BY id ASC LIMIT 1')
      .get(subj.id) as { id: number } | undefined;
    const templateCourse = db
      .prepare('SELECT id, teacher_id, description FROM courses WHERE subject_id = ? AND grade_level = ? ORDER BY id ASC LIMIT 1')
      .get(subj.id, gradeLevel) as { id: number; teacher_id: number; description: string } | undefined;

    const teacherId = subjectTeacher?.id || templateCourse?.teacher_id || fallbackTeacher.id;
    const courseInfo = db
      .prepare(
        `INSERT INTO courses (subject_id, class_id, grade_level, academic_year_id, teacher_id, title, short_name, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        subj.id,
        classId,
        gradeLevel,
        academicYearId,
        teacherId,
        `${subj.name} — Kelas ${className}`,
        `${subj.code}-${className}`,
        templateCourse?.description || subj.description
      );
    const newCourseId = Number(courseInfo.lastInsertRowid);
    createdCourses++;

    if (templateCourse) {
      const templateModules = db
        .prepare('SELECT * FROM learning_modules WHERE course_id = ? ORDER BY sort_order ASC')
        .all(templateCourse.id) as Array<Record<string, unknown>>;

      for (const mod of templateModules) {
        const modInfo = db
          .prepare(
            `INSERT INTO learning_modules (course_id, semester_code, chapter_number, title, allocation_jp, prerequisite, cp_summary, tp_summary, graduate_profile, competencies, status, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            newCourseId,
            mod.semester_code,
            mod.chapter_number,
            mod.title,
            mod.allocation_jp,
            mod.prerequisite,
            mod.cp_summary,
            mod.tp_summary,
            mod.graduate_profile,
            mod.competencies,
            mod.status,
            mod.sort_order
          );
        const newModId = Number(modInfo.lastInsertRowid);

        const mats = db.prepare('SELECT * FROM learning_materials WHERE module_id = ?').all(mod.id) as Array<Record<string, unknown>>;
        for (const m of mats) {
          db.prepare(
            `INSERT INTO learning_materials (module_id, title, intro, objectives, concept_map_json, core_content, submaterials_json, daily_examples, diagram_svg, supporting_table_json, application_examples, case_study, summary, glossary_json, reflection_prompts, references_text, verification_status, cms_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            newModId, m.title, m.intro, m.objectives, m.concept_map_json, m.core_content, m.submaterials_json,
            m.daily_examples, m.diagram_svg, m.supporting_table_json, m.application_examples, m.case_study,
            m.summary, m.glossary_json, m.reflection_prompts, m.references_text, m.verification_status, m.cms_status
          );
        }

        const vids = db.prepare('SELECT * FROM videos WHERE module_id = ?').all(mod.id) as Array<Record<string, unknown>>;
        for (const v of vids) {
          db.prepare(
            'INSERT INTO videos (module_id, title, video_type, source_provider, video_url, duration_minutes, description, needs_teacher_upload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          ).run(newModId, v.title, v.video_type, v.source_provider, v.video_url, v.duration_minutes, v.description, v.needs_teacher_upload);
        }

        const wss = db.prepare('SELECT * FROM worksheets WHERE module_id = ?').all(mod.id) as Array<Record<string, unknown>>;
        for (const w of wss) {
          db.prepare(
            `INSERT INTO worksheets (module_id, title, objective, competencies, theory_foundation, tools_materials, instructions, steps_json, observation_table_headers_json, analysis_questions_json, conclusion_prompt, reflection_prompt, rubric_json, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            newModId, w.title, w.objective, w.competencies, w.theory_foundation, w.tools_materials,
            w.instructions, w.steps_json, w.observation_table_headers_json, w.analysis_questions_json,
            w.conclusion_prompt, w.reflection_prompt, w.rubric_json, w.due_date
          );
        }

        const projs = db.prepare('SELECT * FROM projects WHERE module_id = ?').all(mod.id) as Array<Record<string, unknown>>;
        for (const p of projs) {
          db.prepare(
            `INSERT INTO projects (module_id, title, pedagogical_approach, background, problem_statement, objectives, steps_json, expected_output, documentation_guide, presentation_guide, reflection_prompt, rubric_json, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            newModId, p.title, p.pedagogical_approach, p.background, p.problem_statement, p.objectives,
            p.steps_json, p.expected_output, p.documentation_guide, p.presentation_guide, p.reflection_prompt, p.rubric_json, p.due_date
          );
        }

        const quizList = db.prepare('SELECT * FROM quizzes WHERE module_id = ?').all(mod.id) as Array<Record<string, unknown>>;
        for (const q of quizList) {
          db.prepare(
            `INSERT INTO quizzes (course_id, module_id, title, assessment_kind, description, blueprint_json, time_limit_minutes, max_attempts, shuffle_questions, shuffle_options, is_active_exam, status, question_ids_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            newCourseId, newModId, q.title, q.assessment_kind, q.description, q.blueprint_json,
            q.time_limit_minutes, q.max_attempts, q.shuffle_questions, q.shuffle_options, 0, q.status, q.question_ids_json
          );
        }
      }
    }
    void roman;
  }

  return createdCourses;
}

function enrollStudentInClassCourses(studentId: number, classId: number, religion: string): void {
  const courses = db
    .prepare(
      `SELECT c.id FROM courses c
       JOIN subjects s ON c.subject_id = s.id
       WHERE c.class_id = ? AND (s.is_religion = 0 OR s.religion_name = ?)`
    )
    .all(classId, religion) as Array<{ id: number }>;

  const stmt = db.prepare('INSERT OR IGNORE INTO course_enrollments (course_id, student_id) VALUES (?, ?)');
  for (const c of courses) {
    stmt.run(c.id, studentId);
  }
}

// ---------- ADMIN & ACADEMIC MANAGEMENT ----------
router.get('/admin/users', requireAuth, requireRole('ADMIN', 'KEPSEK'), (_req, res) => {
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role_code, u.is_demo, u.is_active, u.created_at,
              st.grade_level, st.religion, st.nisn, cl.name as class_name,
              t.specialty, t.religion_scope, t.nip,
              child_u.name as child_name
       FROM users u
       LEFT JOIN students st ON st.user_id = u.id
       LEFT JOIN classes cl ON st.class_id = cl.id
       LEFT JOIN teachers t ON t.user_id = u.id
       LEFT JOIN parents p ON p.user_id = u.id
       LEFT JOIN students child_st ON p.student_id = child_st.id
       LEFT JOIN users child_u ON child_st.user_id = child_u.id
       ORDER BY u.id ASC`
    )
    .all();
  res.json({ users });
});

router.post('/admin/users', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { name, email, password, role_code, grade_level, class_id, religion, specialty, religion_scope, nisn, nip, student_id } =
    req.body as Record<string, unknown>;
  if (!name || !email || !password || !role_code) {
    res.status(400).json({ error: 'Nama, email, kata sandi, dan peran wajib diisi.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(String(email).trim());
  if (existing) {
    res.status(409).json({ error: 'Email sudah terdaftar.' });
    return;
  }

  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const uid = Number(
    db
      .prepare('INSERT INTO users (name, email, password_hash, role_code, is_demo, avatar_initials) VALUES (?, ?, ?, ?, 0, ?)')
      .run(String(name).trim(), String(email).trim(), hashPassword(String(password)), String(role_code), initials || 'US').lastInsertRowid
  );

  if (role_code === 'SISWA') {
    const clsId = Number(class_id || 1);
    const cls = db.prepare('SELECT grade_level FROM classes WHERE id = ?').get(clsId) as { grade_level: number } | undefined;
    const gLevel = cls?.grade_level || Number(grade_level || 7);
    const rel = String(religion || 'Islam');
    const stInfo = db
      .prepare('INSERT INTO students (user_id, nisn, class_id, grade_level, religion) VALUES (?, ?, ?, ?, ?)')
      .run(uid, String(nisn || String(Date.now()).slice(-10)), clsId, gLevel, rel);
    enrollStudentInClassCourses(Number(stInfo.lastInsertRowid), clsId, rel);
  } else if (role_code === 'GURU') {
    db.prepare('INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, ?, ?, ?)').run(
      uid,
      String(nip || String(Date.now())),
      String(specialty || 'Mata Pelajaran SMP'),
      religion_scope ? String(religion_scope) : null
    );
  } else if (role_code === 'ORTU') {
    const targetStuId = Number(student_id || 0);
    const fallbackStu = targetStuId
      ? db.prepare('SELECT id FROM students WHERE id = ?').get(targetStuId)
      : db.prepare('SELECT id FROM students ORDER BY id ASC LIMIT 1').get();
    const sid = (fallbackStu as { id: number } | undefined)?.id;
    if (sid) {
      db.prepare('INSERT INTO parents (user_id, student_id, relationship) VALUES (?, ?, ?)').run(uid, sid, 'Orang Tua/Wali');
    }
  }

  logAudit(req.user, 'CREATE_USER', 'users', `Membuat akun baru ${email} (${role_code})`);
  res.json({ id: uid, ok: true });
});

router.post('/admin/users/bulk-csv', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { csvText } = req.body as { csvText?: string };
  if (!csvText || !csvText.trim()) {
    res.status(400).json({ error: 'Konten CSV tidak boleh kosong.' });
    return;
  }

  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    res.status(400).json({ error: 'Tidak ada baris data yang valid.' });
    return;
  }

  const activeYear = db.prepare('SELECT id FROM academic_years WHERE is_active = 1 LIMIT 1').get() as { id: number } | undefined;
  const academicYearId = activeYear?.id || 1;
  const validReligions = ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha'];
  const validRoles = ['ADMIN', 'KEPSEK', 'GURU', 'SISWA', 'ORTU'];

  let created = 0;
  let skipped = 0;
  const errors: string[] = [];

  const tx = db.transaction(() => {
    lines.forEach((line, idx) => {
      const cols = line.split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (idx === 0 && cols[0]?.toLowerCase() === 'name') {
        return; // skip header row
      }
      const [name, email, password, rawRole, className, rawReligion, specialty, nisnOrNip, childEmail] = cols;
      const roleCode = (rawRole || '').toUpperCase();

      if (!name || !email || !password || !validRoles.includes(roleCode)) {
        errors.push(`Baris ${idx + 1}: kolom nama/email/sandi/peran tidak valid.`);
        return;
      }

      const dup = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email);
      if (dup) {
        skipped++;
        return;
      }

      const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('');

      const uid = Number(
        db
          .prepare('INSERT INTO users (name, email, password_hash, role_code, is_demo, avatar_initials) VALUES (?, ?, ?, ?, 0, ?)')
          .run(name, email, hashPassword(password), roleCode, initials || 'US').lastInsertRowid
      );

      if (roleCode === 'SISWA') {
        const rawCls = (className || 'VII-A').trim().toUpperCase();
        const clsMatch = rawCls.match(/^([789])\s*-?\s*([A-Z])$/);
        const targetClass = clsMatch
          ? `${clsMatch[1] === '7' ? 'VII' : clsMatch[1] === '8' ? 'VIII' : 'IX'}-${clsMatch[2]}`
          : rawCls;
        let cls = db.prepare('SELECT id, grade_level FROM classes WHERE lower(name) = lower(?)').get(targetClass) as
          | { id: number; grade_level: number }
          | undefined;

        if (!cls) {
          const inferredGrade = targetClass.startsWith('IX') || targetClass.startsWith('9')
            ? 9
            : targetClass.startsWith('VIII') || targetClass.startsWith('8')
            ? 8
            : 7;
          const cInfo = db
            .prepare('INSERT INTO classes (name, grade_level, academic_year_id) VALUES (?, ?, ?)')
            .run(targetClass, inferredGrade, academicYearId);
          const newCid = Number(cInfo.lastInsertRowid);
          provisionCoursesForClass(newCid, targetClass, inferredGrade, academicYearId);
          cls = { id: newCid, grade_level: inferredGrade };
        }

        const rel = validReligions.includes(rawReligion || '') ? rawReligion! : 'Islam';
        const stInfo = db
          .prepare('INSERT INTO students (user_id, nisn, class_id, grade_level, religion) VALUES (?, ?, ?, ?, ?)')
          .run(uid, nisnOrNip || `${Date.now()}${idx}`.slice(-10), cls.id, cls.grade_level, rel);
        enrollStudentInClassCourses(Number(stInfo.lastInsertRowid), cls.id, rel);
      } else if (roleCode === 'GURU') {
        db.prepare('INSERT INTO teachers (user_id, nip, specialty, religion_scope) VALUES (?, ?, ?, NULL)').run(
          uid,
          nisnOrNip || `${Date.now()}${idx}`,
          specialty || 'Mata Pelajaran SMP'
        );
      } else if (roleCode === 'ORTU') {
        let stu: { id: number } | undefined;
        if (childEmail) {
          stu = db
            .prepare('SELECT s.id FROM students s JOIN users u ON s.user_id = u.id WHERE lower(u.email) = lower(?)')
            .get(childEmail) as { id: number } | undefined;
        }
        if (!stu) {
          stu = db.prepare('SELECT id FROM students ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
        }
        if (stu) {
          db.prepare('INSERT INTO parents (user_id, student_id, relationship) VALUES (?, ?, ?)').run(uid, stu.id, 'Orang Tua/Wali');
        }
      }

      created++;
    });
  });

  tx();
  logAudit(req.user, 'BULK_IMPORT_USERS', 'users', `Impor CSV massal: ${created} dibuat, ${skipped} dilewati`);
  res.json({ ok: true, created, skipped, errors });
});

router.patch('/admin/users/:id/status', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const targetId = Number(req.params.id);
  const { is_active } = req.body as { is_active: boolean };
  if (targetId === req.user!.id && !is_active) {
    res.status(400).json({ error: 'Tidak dapat menonaktifkan akun Administrator yang sedang aktif.' });
    return;
  }
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(is_active ? 1 : 0, targetId);
  logAudit(req.user, 'UPDATE_USER_STATUS', 'users', `Status pengguna #${targetId} diubah menjadi ${is_active ? 'Aktif' : 'Nonaktif'}`);
  res.json({ ok: true });
});

router.patch('/admin/users/:id/reset-password', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const targetId = Number(req.params.id);
  const { newPassword } = req.body as { newPassword?: string };
  if (!newPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Kata sandi baru minimal 8 karakter.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ?, is_demo = 0 WHERE id = ?').run(hashPassword(newPassword), targetId);
  logAudit(req.user, 'RESET_USER_PASSWORD', 'users', `Administrator mengatur ulang kata sandi pengguna #${targetId}`);
  res.json({ ok: true });
});

router.patch('/admin/portal-mode', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { showDemoAccounts } = req.body as { showDemoAccounts: boolean };
  db.prepare("INSERT OR REPLACE INTO system_settings (key, value) VALUES ('show_demo_accounts', ?)").run(
    showDemoAccounts ? 'true' : 'false'
  );
  logAudit(
    req.user,
    'UPDATE_PORTAL_MODE',
    'system_settings',
    `Mode login portal diubah ke: ${showDemoAccounts ? 'Mode Demonstrasi (Akun Demo Tampil)' : 'Mode Sekolah Aktif (Produksi)'}`
  );
  res.json({ ok: true, showDemoAccounts });
});

router.get('/admin/meta', requireAuth, (_req, res) => {
  const academicYears = db.prepare('SELECT * FROM academic_years').all();
  const semesters = db.prepare('SELECT * FROM semesters').all();
  const classes = db
    .prepare(
      `SELECT cl.*, u.name as homeroom_name,
              (SELECT COUNT(*) FROM students s WHERE s.class_id = cl.id) as student_count
       FROM classes cl
       LEFT JOIN teachers t ON cl.homeroom_teacher_id = t.id
       LEFT JOIN users u ON t.user_id = u.id
       ORDER BY cl.grade_level ASC, cl.name ASC`
    )
    .all();
  const subjects = db.prepare('SELECT * FROM subjects ORDER BY id ASC').all();
  const studentsList = db
    .prepare(
      `SELECT s.id, u.name, u.email, s.nisn, cl.name as class_name
       FROM students s
       JOIN users u ON s.user_id = u.id
       JOIN classes cl ON s.class_id = cl.id
       ORDER BY cl.name ASC, u.name ASC`
    )
    .all();
  res.json({ academicYears, semesters, classes, subjects, studentsList });
});

router.post('/admin/classes', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { name, grade_level, academic_year_id } = req.body as { name: string; grade_level: number; academic_year_id: number };
  if (!name || ![7, 8, 9].includes(Number(grade_level))) {
    res.status(400).json({ error: 'Nama kelas dan tingkat (7, 8, atau 9) wajib valid.' });
    return;
  }
  const yearId = Number(academic_year_id || 1);
  const gradeNum = Number(grade_level);
  const info = db
    .prepare('INSERT INTO classes (name, grade_level, academic_year_id) VALUES (?, ?, ?)')
    .run(String(name).trim(), gradeNum, yearId);
  const classId = Number(info.lastInsertRowid);
  const createdCourses = provisionCoursesForClass(classId, String(name).trim(), gradeNum, yearId);
  logAudit(req.user, 'CREATE_CLASS', 'classes', `Membuat kelas ${name} (Kelas ${gradeNum}) & ${createdCourses} ruang mapel otomatis`);
  res.json({ id: classId, createdCourses, ok: true });
});

router.get('/admin/backup', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const snapshot = {
    exportedAt: new Date().toISOString(),
    academicYears: db.prepare('SELECT * FROM academic_years').all(),
    semesters: db.prepare('SELECT * FROM semesters').all(),
    classes: db.prepare('SELECT * FROM classes').all(),
    subjects: db.prepare('SELECT * FROM subjects').all(),
    courses: db.prepare('SELECT * FROM courses').all(),
    curriculumDocuments: db.prepare('SELECT * FROM curriculum_documents').all(),
    learningOutcomes: db.prepare('SELECT * FROM learning_outcomes').all(),
    learningObjectives: db.prepare('SELECT * FROM learning_objectives').all(),
    learningModules: db.prepare('SELECT * FROM learning_modules').all(),
    questionsCount: (db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number }).c,
    gradingPolicy: db.prepare('SELECT * FROM grading_policies').all(),
  };
  logAudit(req.user, 'EXPORT_BACKUP', 'system', 'Administrator mengunduh cadangan struktur data akademik.');
  res.json(snapshot);
});

router.get('/admin/export-project-zip', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const { buffer, fileCount } = buildProjectSourceZip(process.cwd());
  logAudit(req.user, 'EXPORT_PROJECT_ZIP', 'system', `Administrator mengunduh paket kode sumber proyek (${fileCount} berkas) untuk GitHub/hosting.`);
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="lms-upt-smpn2-gandusari.zip"');
  res.setHeader('X-Exported-Files', String(fileCount));
  res.send(buffer);
});

router.get('/admin/students-roster-summary', requireAuth, requireRole('ADMIN'), (_req, res) => {
  const roster = loadStudentRoster(process.cwd());
  res.json({ available: roster.length > 0, count: roster.length });
});

router.get('/admin/export-students-accounts-zip', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const requestedPassword = String(req.query.password || 'Smpn2Gandusari2026!').trim();
  if (requestedPassword.length < 8) {
    res.status(400).json({ error: 'Password universal siswa minimal 8 karakter.' });
    return;
  }
  const { buffer, studentCount } = buildStudentRosterZip(requestedPassword, process.cwd());
  logAudit(
    req.user,
    'EXPORT_STUDENTS_ACCOUNTS_ZIP',
    'users',
    `Administrator mengunduh paket akun massal ${studentCount} siswa UPT SMPN 2 Gandusari.`
  );
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="akun_923_siswa_upt_smpn2_gandusari.zip"');
  res.send(buffer);
});

router.get('/admin/export-subject-admins-csv', requireAuth, requireRole('ADMIN'), (req: AuthedRequest, res) => {
  const subjects = db
    .prepare('SELECT id, code, name, grade_restriction FROM subjects ORDER BY id ASC')
    .all() as Array<{ id: number; code: string; name: string; grade_restriction: string }>;

  const rows = subjects.map((s, idx) => {
    const cfg = SUBJECT_ADMIN_ACCOUNTS.find((a) => a.code === s.code);
    const email = cfg?.email || `admin.${s.code.toLowerCase()}@smpn2.id`;
    const adminName = cfg?.adminName || `Admin Mapel ${s.name}`;
    const gradesLabel =
      s.grade_restriction === '7'
        ? 'Kelas VII'
        : s.grade_restriction === '8,9'
        ? 'Kelas VIII & IX'
        : 'Kelas VII, VIII & IX';
    return `${idx + 1};${s.code};${s.name};${adminName};${gradesLabel};${email};${SUBJECT_ADMIN_DEFAULT_PASSWORD}`;
  });

  const csv = '\uFEFF' + ['No;Kode Mapel;Mata Pelajaran;Nama Akun;Akses Kelas;Email Login;Password Awal', ...rows].join('\r\n') + '\r\n';
  logAudit(req.user, 'EXPORT_SUBJECT_ADMINS_CSV', 'users', 'Administrator mengunduh daftar 16 akun Admin Mata Pelajaran.');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="daftar_16_admin_mapel_upt_smpn2_gandusari.csv"');
  res.send(csv);
});

router.get('/notifications', requireAuth, (req: AuthedRequest, res) => {
  const list = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(req.user!.id);
  res.json({ notifications: list });
});

router.patch('/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

router.get('/audit-logs', requireAuth, requireRole('ADMIN', 'KEPSEK'), (_req, res) => {
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50').all();
  res.json({ logs });
});

export default router;
