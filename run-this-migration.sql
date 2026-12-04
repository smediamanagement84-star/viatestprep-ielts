-- ============================================================
-- ViATestPrep MASTER SUPABASE DATABASE SCHEMA & MIGRATION SCRIPT
-- Copy & paste this entire SQL script into your Supabase SQL Editor and click RUN.
-- 100% Safe to execute multiple times (idempotent IF NOT EXISTS commands).
-- ============================================================

-- 1. CONSULTANCIES TABLE
CREATE TABLE IF NOT EXISTS consultancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  plan_name TEXT NOT NULL,          -- 'Starter', 'Growth', 'Enterprise', 'Developer Bypass'
  duration_days INT NOT NULL,       -- 30, 90, 365
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id);
ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_used BOOLEAN DEFAULT false;
ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_phone TEXT;
ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS google_sub TEXT;

-- 2. STUDENTS TABLE
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  student_id TEXT UNIQUE,
  target_band NUMERIC(2,1) DEFAULT 7.0,
  status TEXT DEFAULT 'Active',
  access_expires_at TIMESTAMP WITH TIME ZONE,
  access_level TEXT DEFAULT 'full',
  access_token TEXT UNIQUE,
  auth_user_id UUID REFERENCES auth.users(id),
  stage TEXT DEFAULT 'Enrolled',
  next_follow_up DATE,
  activity_log JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  tuition_fee INT,
  tuition_status TEXT DEFAULT 'Pending',
  tuition_method TEXT,
  tuition_date DATE,
  completed_modules JSONB DEFAULT '[]'::jsonb,
  target_track TEXT DEFAULT '7.0',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE students ADD COLUMN IF NOT EXISTS access_token TEXT UNIQUE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS student_id TEXT UNIQUE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS access_level TEXT DEFAULT 'full';
ALTER TABLE students ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id);
ALTER TABLE students ALTER COLUMN access_expires_at DROP NOT NULL;
ALTER TABLE students ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT 'Enrolled';
ALTER TABLE students ADD COLUMN IF NOT EXISTS next_follow_up DATE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS activity_log JSONB DEFAULT '[]'::jsonb;
ALTER TABLE students ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS tuition_fee INT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS tuition_paid_amount INT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS tuition_status TEXT DEFAULT 'Pending';
ALTER TABLE students ADD COLUMN IF NOT EXISTS tuition_method TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS tuition_date DATE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS completed_modules JSONB DEFAULT '[]'::jsonb;
ALTER TABLE students ADD COLUMN IF NOT EXISTS target_track TEXT DEFAULT '7.0';

-- 3. MOCK TEST HISTORY TABLE
CREATE TABLE IF NOT EXISTS mock_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  module_type TEXT NOT NULL,
  listening_band NUMERIC(2,1),
  reading_band NUMERIC(2,1),
  writing_task1 TEXT,
  writing_task2 TEXT,
  writing_band NUMERIC(2,1),
  writing_task1_band NUMERIC(2,1),
  writing_task2_band NUMERIC(2,1),
  writing_feedback TEXT,
  writing_auto_graded BOOLEAN DEFAULT true,
  correct_count INT,
  total_questions INT,
  answer_review JSONB,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task1 TEXT;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task2 TEXT;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_band NUMERIC(2,1);
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task1_band NUMERIC(2,1);
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task2_band NUMERIC(2,1);
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_feedback TEXT;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_auto_graded BOOLEAN DEFAULT true;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS correct_count INT;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS total_questions INT;
ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS answer_review JSONB;

-- 4. SPEAKING GRADES TABLE
CREATE TABLE IF NOT EXISTS speaking_grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  cue_card_title TEXT NOT NULL,
  fluency_score NUMERIC(2,1) NOT NULL,
  vocab_score NUMERIC(2,1) NOT NULL,
  grammar_score NUMERIC(2,1) NOT NULL,
  pronunciation_score NUMERIC(2,1) NOT NULL,
  overall_band NUMERIC(2,1) NOT NULL,
  feedback TEXT,
  audio_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE speaking_grades ADD COLUMN IF NOT EXISTS fluency_band NUMERIC(2,1);
ALTER TABLE speaking_grades ADD COLUMN IF NOT EXISTS lexical_band NUMERIC(2,1);
ALTER TABLE speaking_grades ADD COLUMN IF NOT EXISTS grammar_band NUMERIC(2,1);
ALTER TABLE speaking_grades ADD COLUMN IF NOT EXISTS pron_band NUMERIC(2,1);

-- 5. PAYMENT ORDERS TABLE
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_uuid TEXT UNIQUE NOT NULL,
  gateway TEXT NOT NULL,
  gateway_ref TEXT,
  plan_name TEXT NOT NULL,
  duration_days INT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  consultancy_name TEXT NOT NULL,
  consultancy_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reference_id TEXT,
  payer_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS gateway_ref TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS reference_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payer_phone TEXT;

-- 6. STUDENT ERROR REPORTS TABLE (COMMERCIAL GRADE)
CREATE TABLE IF NOT EXISTS error_reports (
  id TEXT PRIMARY KEY,
  student_id TEXT,
  student_name TEXT,
  consultancy_id TEXT,
  section TEXT,
  label TEXT,
  error_type TEXT,
  description TEXT,
  question_ref TEXT,
  status TEXT DEFAULT 'open',
  resolution_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'medium';
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS workflow_status TEXT DEFAULT 'open';
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS duplicate_of TEXT;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS report_count INT DEFAULT 1;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS assigned_to TEXT;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS resolved_by TEXT;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS page_url TEXT;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS user_agent TEXT;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS app_context JSONB DEFAULT '{}'::jsonb;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS audit_log JSONB DEFAULT '[]'::jsonb;
ALTER TABLE error_reports ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_error_reports_status ON error_reports(status);
CREATE INDEX IF NOT EXISTS idx_error_reports_workflow_status ON error_reports(workflow_status);
CREATE INDEX IF NOT EXISTS idx_error_reports_severity ON error_reports(severity);
CREATE INDEX IF NOT EXISTS idx_error_reports_dedupe ON error_reports(section, question_ref, error_type);

-- 7. SYSTEM NOTIFICATIONS TABLE (BACKEND DEV ALERTS)
CREATE TABLE IF NOT EXISTS system_notifications (
  id TEXT PRIMARY KEY,
  type TEXT DEFAULT 'error_report',
  title TEXT,
  message TEXT,
  meta JSONB,
  dev_status TEXT DEFAULT 'UNREAD',
  priority TEXT DEFAULT 'HIGH',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

-- 8. STANDALONE TASK 2 WRITING PRACTICE SUBMISSIONS
CREATE TABLE IF NOT EXISTS writing_practice_submissions (
  id TEXT PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  student_name TEXT,
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  prompt_id INT NOT NULL,
  prompt_text TEXT,
  essay_text TEXT NOT NULL,
  evaluation JSONB NOT NULL,
  teacher_notes TEXT DEFAULT '',
  teacher_band_override NUMERIC(2,1),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. PERFORMANCE INDEXES FOR PRODUCTION QUERY SPEED
CREATE INDEX IF NOT EXISTS idx_students_consultancy ON students(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);
CREATE INDEX IF NOT EXISTS idx_mock_history_student ON mock_history(student_id);
CREATE INDEX IF NOT EXISTS idx_error_reports_consultancy ON error_reports(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_dev_notifications_status ON system_notifications(dev_status);
CREATE INDEX IF NOT EXISTS idx_writing_practice_student ON writing_practice_submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_writing_practice_consultancy ON writing_practice_submissions(consultancy_id);

-- 10. DATA MIGRATION CLEANUP
UPDATE students SET stage = 'Completed' WHERE status = 'Completed' AND stage = 'Enrolled';

-- ============================================================
-- 11. CRM PHASE 3 TABLES & COLUMNS (100% IDEMPOTENT / NULLABLE)
-- ============================================================
ALTER TABLE students ADD COLUMN IF NOT EXISTS inquiry_source TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS batch_id UUID;

-- Structured notes & activity log per student (author, role, timestamp)
CREATE TABLE IF NOT EXISTS student_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  author_name TEXT,
  author_role TEXT,
  note_type TEXT DEFAULT 'note',
  note_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fee installments & due tracking per student
CREATE TABLE IF NOT EXISTS fee_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  title TEXT,
  amount INT NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Classroom batches & daily attendance
CREATE TABLE IF NOT EXISTS batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  schedule TEXT,
  instructor TEXT,
  capacity INT DEFAULT 25,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS batch_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES batches(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'present',
  marked_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(batch_id, student_id, session_date)
);

-- Random, revocable, expiring read-only parent progress report links
CREATE TABLE IF NOT EXISTS parent_report_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Consultancy staff accounts with role-based permissions (counsellor / teacher / accountant)
CREATE TABLE IF NOT EXISTS consultancy_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'counsellor',
  password_hash TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
CREATE INDEX IF NOT EXISTS idx_student_notes_student ON student_notes(student_id);
CREATE INDEX IF NOT EXISTS idx_student_notes_consultancy ON student_notes(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_fee_installments_consultancy ON fee_installments(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_fee_installments_student ON fee_installments(student_id);
CREATE INDEX IF NOT EXISTS idx_fee_installments_due ON fee_installments(due_date);
CREATE INDEX IF NOT EXISTS idx_batches_consultancy ON batches(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_batch_attendance_batch_date ON batch_attendance(batch_id, session_date);
CREATE INDEX IF NOT EXISTS idx_parent_links_token ON parent_report_links(token);
CREATE INDEX IF NOT EXISTS idx_parent_links_student ON parent_report_links(student_id);
CREATE INDEX IF NOT EXISTS idx_consultancy_members_consultancy ON consultancy_members(consultancy_id);
CREATE INDEX IF NOT EXISTS idx_consultancy_members_email ON consultancy_members(email);

-- ============================================================
-- 12. 7-DAY FREE TRIAL ANTI-ABUSE LEDGER (ONE TRIAL PER CONSULTANCY / GOOGLE ACCOUNT / DEVICE)
-- ============================================================
CREATE TABLE IF NOT EXISTS trial_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  user_id UUID,
  google_sub TEXT,
  email TEXT NOT NULL,
  canonical_email TEXT NOT NULL,
  phone_hash TEXT,
  consultancy_name_norm TEXT,
  device_hash TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trial_claims_canonical_email ON trial_claims(canonical_email);
CREATE INDEX IF NOT EXISTS idx_trial_claims_google_sub ON trial_claims(google_sub);
CREATE INDEX IF NOT EXISTS idx_trial_claims_phone_hash ON trial_claims(phone_hash);
CREATE INDEX IF NOT EXISTS idx_trial_claims_device_hash ON trial_claims(device_hash);
CREATE INDEX IF NOT EXISTS idx_trial_claims_ip_hash_created ON trial_claims(ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_trial_claims_name_norm ON trial_claims(consultancy_name_norm);
