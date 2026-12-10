export type RoleCode = 'ADMIN' | 'KEPSEK' | 'GURU' | 'SISWA' | 'ORTU';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role_code: RoleCode;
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

export interface DemoAccountHint {
  id: number;
  name: string;
  email: string;
  role_code: RoleCode;
}

export interface AuthStatus {
  mode: 'DEMO_MODE' | 'MOODLE_LIVE';
  adminClaimed: boolean;
  adminEnvConfigured: boolean;
  showDemoAccounts?: boolean;
  demoAccounts: DemoAccountHint[];
}

export interface CourseItem {
  id: number;
  title: string;
  short_name: string;
  grade_level: 7 | 8 | 9;
  description: string;
  moodle_course_id: number | null;
  subject_id: number;
  subject_code: string;
  subject_name: string;
  category: string;
  is_religion: number;
  religion_name: string | null;
  class_id: number;
  class_name: string;
  teacher_name: string;
  module_count: number;
}

export interface LearningMaterial {
  id: number;
  module_id: number;
  title: string;
  intro: string;
  objectives: string;
  concept_map_json: string;
  core_content: string;
  submaterials_json: string;
  daily_examples: string;
  diagram_svg: string | null;
  supporting_table_json: string | null;
  application_examples: string;
  case_study: string;
  summary: string;
  glossary_json: string;
  reflection_prompts: string;
  references_text: string;
  verification_status: string;
  cms_status: 'Draft' | 'Menunggu Review' | 'Disetujui' | 'Dipublikasikan' | 'Diarsipkan';
  attachment_name: string | null;
  attachment_type: string | null;
  updated_at: string;
}

export interface VideoItem {
  id: number;
  module_id: number;
  title: string;
  video_type: string;
  source_provider: string;
  video_url: string | null;
  duration_minutes: number;
  description: string;
  needs_teacher_upload: number;
}

export interface WorksheetSummary {
  id: number;
  module_id: number;
  title: string;
  objective: string;
  competencies: string;
  theory_foundation: string;
  tools_materials: string;
  instructions: string;
  steps_json: string;
  observation_table_headers_json: string;
  analysis_questions_json: string;
  conclusion_prompt: string;
  reflection_prompt: string;
  rubric_json: string;
  due_date: string | null;
  subject_code?: string;
  subject_name?: string;
  subject_category?: string;
  grade_level?: number;
  chapter_number?: number;
  semester_code?: string;
}

export interface ProjectSummary {
  id: number;
  module_id: number;
  title: string;
  pedagogical_approach: string;
  background: string;
  problem_statement: string;
  objectives: string;
  steps_json: string;
  expected_output: string;
  documentation_guide: string;
  presentation_guide: string;
  reflection_prompt: string;
  rubric_json: string;
  due_date: string | null;
}

export interface QuizSummary {
  id: number;
  title: string;
  assessment_kind: string;
  time_limit_minutes: number;
  max_attempts: number;
  is_active_exam: number;
  status: string;
}

export interface ModuleItem {
  id: number;
  course_id: number;
  semester_code: 'Ganjil' | 'Genap';
  chapter_number: number;
  title: string;
  allocation_jp: number;
  prerequisite: string;
  cp_summary: string;
  tp_summary: string;
  graduate_profile: string;
  competencies: string;
  status: string;
  materials: LearningMaterial[];
  videos: VideoItem[];
  worksheets: WorksheetSummary[];
  projects: ProjectSummary[];
  quizzes: QuizSummary[];
  progress: {
    material_read: number;
    video_watched: number;
    lkpd_done: number;
    project_done: number;
    quiz_done: number;
    completion_pct: number;
  } | null;
}

export interface QuestionItem {
  id: number;
  bank_id: number;
  tp_code: string;
  question_type: 'PG' | 'PG_KOMPLEKS' | 'BENAR_SALAH' | 'MENJODOHKAN' | 'ISIAN_SINGKAT' | 'URAIAN';
  difficulty: 'Mudah' | 'Sedang' | 'Sulit';
  competency: string;
  indicator: string;
  prompt: string;
  options_json: string;
  answer_key_json?: string;
  explanation?: string;
  year_created?: number;
}

export interface MoodlePublicConfig {
  mode: 'DEMO_MODE' | 'MOODLE_LIVE';
  base_url: string;
  ws_endpoint: string;
  service_name: string;
  has_token: boolean;
  connection_status: string;
  last_sync_at: string | null;
}
