import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dbPath = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : path.resolve(process.cwd(), 'data', 'smp_lms.db');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role_code TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      avatar_initials TEXT NOT NULL DEFAULT 'US',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS academic_years (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS semesters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      academic_year_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (7, 8, 9)),
      academic_year_id INTEGER NOT NULL,
      homeroom_teacher_id INTEGER,
      moodle_cohort_id TEXT,
      FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      nisn TEXT NOT NULL,
      class_id INTEGER NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (7, 8, 9)),
      religion TEXT NOT NULL CHECK (religion IN ('Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha')),
      moodle_user_id INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      nip TEXT NOT NULL,
      specialty TEXT NOT NULL,
      subject_id INTEGER,
      religion_scope TEXT,
      moodle_user_id INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS parents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      student_id INTEGER NOT NULL,
      relationship TEXT NOT NULL DEFAULT 'Orang Tua/Wali',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      is_religion INTEGER NOT NULL DEFAULT 0,
      religion_name TEXT,
      grade_restriction TEXT NOT NULL DEFAULT '7,8,9',
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (7, 8, 9)),
      academic_year_id INTEGER NOT NULL,
      teacher_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      short_name TEXT NOT NULL,
      moodle_course_id INTEGER,
      moodle_category_id INTEGER,
      description TEXT NOT NULL,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE,
      FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS course_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(course_id, student_id),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS curriculum_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      document_number TEXT NOT NULL,
      issuer TEXT NOT NULL,
      publish_year INTEGER NOT NULL,
      category TEXT NOT NULL,
      summary TEXT NOT NULL,
      source_url TEXT NOT NULL,
      verification_status TEXT NOT NULL CHECK (verification_status IN ('Terverifikasi Resmi', 'Memerlukan Verifikasi Guru', 'Arsip')),
      last_updated TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS learning_outcomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      phase TEXT NOT NULL DEFAULT 'Fase D',
      element_name TEXT NOT NULL,
      cp_text TEXT NOT NULL,
      curriculum_doc_id INTEGER,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
      FOREIGN KEY (curriculum_doc_id) REFERENCES curriculum_documents(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS learning_objectives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (7, 8, 9)),
      semester_code TEXT NOT NULL CHECK (semester_code IN ('Ganjil', 'Genap')),
      code TEXT NOT NULL,
      tp_text TEXT NOT NULL,
      atp_order INTEGER NOT NULL DEFAULT 1,
      prerequisite_tp TEXT,
      graduate_profile TEXT NOT NULL,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS references_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER,
      grade_level INTEGER,
      title TEXT NOT NULL,
      author_or_publisher TEXT NOT NULL,
      ref_type TEXT NOT NULL,
      publish_year INTEGER NOT NULL,
      source_url TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Terverifikasi Resmi',
      last_updated TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS learning_modules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      semester_code TEXT NOT NULL CHECK (semester_code IN ('Ganjil', 'Genap')),
      chapter_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      allocation_jp INTEGER NOT NULL DEFAULT 6,
      prerequisite TEXT NOT NULL,
      cp_summary TEXT NOT NULL,
      tp_summary TEXT NOT NULL,
      graduate_profile TEXT NOT NULL,
      competencies TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Dipublikasikan' CHECK (status IN ('Draft', 'Menunggu Review', 'Disetujui', 'Dipublikasikan', 'Diarsipkan')),
      publish_at TEXT,
      sort_order INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      unit_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      topic_id INTEGER,
      title TEXT NOT NULL,
      intro TEXT NOT NULL,
      objectives TEXT NOT NULL,
      concept_map_json TEXT NOT NULL,
      core_content TEXT NOT NULL,
      submaterials_json TEXT NOT NULL,
      daily_examples TEXT NOT NULL,
      diagram_svg TEXT,
      supporting_table_json TEXT,
      application_examples TEXT NOT NULL,
      case_study TEXT NOT NULL,
      summary TEXT NOT NULL,
      glossary_json TEXT NOT NULL,
      reflection_prompts TEXT NOT NULL,
      references_text TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Terverifikasi',
      cms_status TEXT NOT NULL DEFAULT 'Dipublikasikan' CHECK (cms_status IN ('Draft', 'Menunggu Review', 'Disetujui', 'Dipublikasikan', 'Diarsipkan')),
      attachment_name TEXT,
      attachment_type TEXT,
      created_by INTEGER,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      video_type TEXT NOT NULL CHECK (video_type IN ('Penjelasan Konsep', 'Demonstrasi', 'Eksperimen', 'Pendukung')),
      source_provider TEXT NOT NULL,
      video_url TEXT,
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      needs_teacher_upload INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS worksheets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      objective TEXT NOT NULL,
      competencies TEXT NOT NULL,
      theory_foundation TEXT NOT NULL,
      tools_materials TEXT NOT NULL,
      instructions TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      observation_table_headers_json TEXT NOT NULL,
      analysis_questions_json TEXT NOT NULL,
      conclusion_prompt TEXT NOT NULL,
      reflection_prompt TEXT NOT NULL,
      rubric_json TEXT NOT NULL,
      due_date TEXT,
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS worksheet_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      worksheet_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      observation_data_json TEXT NOT NULL,
      analysis_answers_json TEXT NOT NULL,
      activity_result TEXT NOT NULL,
      conclusion TEXT NOT NULL,
      reflection TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Dikumpulkan' CHECK (status IN ('Draft', 'Dikumpulkan', 'Dinilai')),
      score REAL,
      teacher_feedback TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      graded_at TEXT,
      UNIQUE(worksheet_id, student_id),
      FOREIGN KEY (worksheet_id) REFERENCES worksheets(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      pedagogical_approach TEXT NOT NULL CHECK (pedagogical_approach IN ('Project Based Learning', 'Problem Based Learning', 'Inquiry Learning', 'Discovery Learning', 'Pembelajaran Kontekstual')),
      background TEXT NOT NULL,
      problem_statement TEXT NOT NULL,
      objectives TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      expected_output TEXT NOT NULL,
      documentation_guide TEXT NOT NULL,
      presentation_guide TEXT NOT NULL,
      reflection_prompt TEXT NOT NULL,
      rubric_json TEXT NOT NULL,
      due_date TEXT,
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS project_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      product_summary TEXT NOT NULL,
      documentation_notes TEXT NOT NULL,
      presentation_link TEXT,
      reflection TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Dikumpulkan' CHECK (status IN ('Draft', 'Dikumpulkan', 'Dinilai')),
      score REAL,
      rubric_scores_json TEXT,
      teacher_feedback TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      graded_at TEXT,
      UNIQUE(project_id, student_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      module_id INTEGER,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      due_date TEXT NOT NULL,
      max_score REAL NOT NULL DEFAULT 100,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS question_banks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (7, 8, 9)),
      semester_code TEXT NOT NULL,
      title TEXT NOT NULL,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bank_id INTEGER NOT NULL,
      module_id INTEGER,
      tp_code TEXT NOT NULL,
      question_type TEXT NOT NULL CHECK (question_type IN ('PG', 'PG_KOMPLEKS', 'BENAR_SALAH', 'MENJODOHKAN', 'ISIAN_SINGKAT', 'URAIAN')),
      difficulty TEXT NOT NULL CHECK (difficulty IN ('Mudah', 'Sedang', 'Sulit')),
      competency TEXT NOT NULL,
      indicator TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options_json TEXT NOT NULL,
      answer_key_json TEXT NOT NULL,
      explanation TEXT NOT NULL,
      year_created INTEGER NOT NULL DEFAULT 2026,
      FOREIGN KEY (bank_id) REFERENCES question_banks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      module_id INTEGER,
      title TEXT NOT NULL,
      assessment_kind TEXT NOT NULL CHECK (assessment_kind IN ('Diagnostik', 'Formatif', 'Sumatif Bab', 'Sumatif Semester')),
      description TEXT NOT NULL,
      blueprint_json TEXT NOT NULL,
      time_limit_minutes INTEGER NOT NULL DEFAULT 30,
      max_attempts INTEGER NOT NULL DEFAULT 2,
      shuffle_questions INTEGER NOT NULL DEFAULT 1,
      shuffle_options INTEGER NOT NULL DEFAULT 1,
      is_active_exam INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Dipublikasikan',
      question_ids_json TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      attempt_number INTEGER NOT NULL DEFAULT 1,
      answers_json TEXT NOT NULL,
      auto_score REAL NOT NULL DEFAULT 0,
      manual_score REAL,
      total_score REAL NOT NULL DEFAULT 0,
      needs_manual_grading INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Selesai' CHECK (status IN ('Berlangsung', 'Menunggu Koreksi Guru', 'Selesai')),
      teacher_feedback TEXT,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      submitted_at TEXT,
      FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('Diagnostik', 'Formatif', 'Sumatif')),
      domain TEXT NOT NULL CHECK (domain IN ('Pengetahuan', 'Keterampilan', 'Sikap')),
      kisi_kisi TEXT NOT NULL,
      rubric_json TEXT NOT NULL,
      max_score REAL NOT NULL DEFAULT 100,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rubrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subject_id INTEGER,
      criteria_json TEXT NOT NULL,
      created_by INTEGER
    );

    CREATE TABLE IF NOT EXISTS grades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      semester_code TEXT NOT NULL,
      formative_avg REAL NOT NULL DEFAULT 0,
      summative_avg REAL NOT NULL DEFAULT 0,
      lkpd_avg REAL NOT NULL DEFAULT 0,
      project_avg REAL NOT NULL DEFAULT 0,
      attitude_score REAL NOT NULL DEFAULT 0,
      final_score REAL NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      remedial_status TEXT NOT NULL DEFAULT 'Tuntas',
      teacher_note TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, course_id, semester_code),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grading_policies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_name TEXT NOT NULL DEFAULT 'UPT SMPN 2 Gandusari',
      kktp_threshold REAL NOT NULL DEFAULT 75,
      weight_formative INTEGER NOT NULL DEFAULT 25,
      weight_lkpd INTEGER NOT NULL DEFAULT 20,
      weight_project INTEGER NOT NULL DEFAULT 25,
      weight_summative INTEGER NOT NULL DEFAULT 30,
      allow_parent_view INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      session_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Hadir', 'Izin', 'Sakit', 'Alpa')),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      module_id INTEGER NOT NULL,
      material_read INTEGER NOT NULL DEFAULT 0,
      video_watched INTEGER NOT NULL DEFAULT 0,
      lkpd_done INTEGER NOT NULL DEFAULT 0,
      project_done INTEGER NOT NULL DEFAULT 0,
      quiz_done INTEGER NOT NULL DEFAULT 0,
      completion_pct INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, module_id),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (module_id) REFERENCES learning_modules(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Akademik',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      target_role TEXT NOT NULL DEFAULT 'ALL',
      author_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT,
      action TEXT NOT NULL,
      resource TEXT NOT NULL,
      detail TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS moodle_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      mode TEXT NOT NULL DEFAULT 'DEMO_MODE' CHECK (mode IN ('DEMO_MODE', 'MOODLE_LIVE')),
      base_url TEXT NOT NULL DEFAULT '',
      ws_endpoint TEXT NOT NULL DEFAULT '/webservice/rest/server.php',
      service_name TEXT NOT NULL DEFAULT 'smp_lms_webservice',
      encrypted_token TEXT NOT NULL DEFAULT '',
      connection_status TEXT NOT NULL DEFAULT 'Belum Terhubung (Mode Demonstrasi)',
      last_sync_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS moodle_sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sync_type TEXT NOT NULL,
      status TEXT NOT NULL,
      records_processed INTEGER NOT NULL DEFAULT 0,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER,
      module_id INTEGER,
      draft_type TEXT NOT NULL CHECK (draft_type IN ('Materi', 'LKPD', 'Soal', 'Rubrik', 'Riset')),
      title TEXT NOT NULL,
      content_json TEXT NOT NULL,
      review_status TEXT NOT NULL DEFAULT 'Menunggu Review Guru' CHECK (review_status IN ('Menunggu Review Guru', 'Disetujui', 'Ditolak', 'Dipublikasikan')),
      created_by INTEGER NOT NULL,
      reviewed_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const teacherCols = db.prepare('PRAGMA table_info(teachers)').all() as Array<{ name: string }>;
  if (!teacherCols.some((c) => c.name === 'subject_id')) {
    db.exec('ALTER TABLE teachers ADD COLUMN subject_id INTEGER');
  }

  db.prepare(
    `UPDATE grading_policies
     SET school_name = 'UPT SMPN 2 Gandusari'
     WHERE school_name LIKE 'SMP Digital Nusantara%' OR school_name LIKE 'UPT SMPN 2 Gandusari (Mode Demonstrasi)%'`
  ).run();
}

export default db;
