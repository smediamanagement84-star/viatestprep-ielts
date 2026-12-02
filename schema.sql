-- 1. Consultancies Table
CREATE TABLE IF NOT EXISTS consultancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  plan_name TEXT NOT NULL,          -- 'Starter', 'Growth', 'Enterprise', or 'None' before first payment
  duration_days INT NOT NULL,       -- 30, 90, 365, or 0 before first payment
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  -- Ties this row to a real Supabase Auth account (email+password login),
  -- set by /api/consultancy/register.js right after signup. Lets the CRM
  -- know which row is "mine" from a verified session instead of trusting a
  -- client-typed email - the previous design let anyone who knew a paying
  -- consultancy's email initiate a checkout that overwrote their plan.
  owner_user_id UUID REFERENCES auth.users(id),
  trial_used BOOLEAN DEFAULT false,
  trial_started_at TIMESTAMP WITH TIME ZONE,
  trial_ends_at TIMESTAMP WITH TIME ZONE,
  trial_phone TEXT,
  google_sub TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Run this in your Supabase SQL Editor if `consultancies` already exists without it:
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_used BOOLEAN DEFAULT false;
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS trial_phone TEXT;
-- ALTER TABLE consultancies ADD COLUMN IF NOT EXISTS google_sub TEXT;

-- 2. Students Table
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consultancy_id UUID REFERENCES consultancies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  student_id TEXT UNIQUE,           -- display ID shown in the CRM, e.g. 'VTP-0001'
  target_band NUMERIC(2,1) DEFAULT 7.0,
  status TEXT DEFAULT 'Active',     -- 'Active', 'Completed', 'Paused'
  -- NULL means "no expiry" - used by self-serve free accounts, which have no
  -- paid term yet. Consultancy-managed students always get a real date.
  access_expires_at TIMESTAMP WITH TIME ZONE,
  access_level TEXT DEFAULT 'full', -- 'full' or 'mocks' - set by the consultancy when registering a student
  -- The secret half of a student's personal "?student=<token>" login link.
  -- Generated client-side (crypto.randomUUID()) when a consultancy adds the
  -- student in the CRM. Anyone holding this token can log in as this student
  -- (same trust model as the site's owner-bypass key) - it is only ever
  -- shown to CRM staff via "Copy Access Link", never listed anywhere public.
  access_token TEXT UNIQUE,
  -- Set for self-serve students who signed up themselves (real Supabase Auth
  -- account, email+password) rather than being added by a consultancy.
  -- consultancy_id is NULL for these; a student row only ever has one of
  -- consultancy_id (consultancy-managed) or auth_user_id (self-serve) as its
  -- real "owner", never both.
  auth_user_id UUID REFERENCES auth.users(id),
  -- CRM pipeline stage: 'Inquiry', 'Enrolled', 'Mock Testing', 'Exam Ready',
  -- 'Completed'. Orthogonal to `status`, which is just Active/Paused.
  stage TEXT DEFAULT 'Enrolled',
  next_follow_up DATE,               -- when the consultancy should next contact this student
  activity_log JSONB DEFAULT '[]'::jsonb, -- dated CRM entries: [{ date, type: 'note'|'stage'|'followup', text }]
  notes TEXT,                        -- free-form academic notes from the CRM profile
  completed_modules JSONB DEFAULT '[]'::jsonb,
  target_track TEXT DEFAULT '7.0',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Run these in your Supabase SQL Editor if `students` already exists without them:
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS access_token TEXT UNIQUE;
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS student_id TEXT UNIQUE;
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS access_level TEXT DEFAULT 'full';
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE students ALTER COLUMN access_expires_at DROP NOT NULL;
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS completed_modules JSONB DEFAULT '[]'::jsonb;
-- ALTER TABLE students ADD COLUMN IF NOT EXISTS target_track TEXT DEFAULT '7.0';

-- 3. Mock Test History Table (Reading / Listening / Writing scores and essays)
CREATE TABLE IF NOT EXISTS mock_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,          -- e.g. 'Cambridge 18 - Test 1'
  module_type TEXT NOT NULL,        -- 'listening', 'reading', 'writing'
  listening_band NUMERIC(2,1),
  reading_band NUMERIC(2,1),
  writing_task1 TEXT,
  writing_task2 TEXT,
  writing_band NUMERIC(2,1),         -- combined overall Writing band: (task1 + 2*task2)/3, IELTS-rounded
  -- Per-task bands + structured feedback from the automated rule-based
  -- grader (api/_lib/writingGrader.js) - no AI/LLM involved, purely text
  -- statistics (word count, structure, cohesive devices, lexical diversity,
  -- sentence complexity) scored against real IELTS band descriptor proxies.
  -- A tutor can review/override these via the CRM's Writing Grader, which
  -- flips writing_auto_graded to false once they save their own scores.
  writing_task1_band NUMERIC(2,1),
  writing_task2_band NUMERIC(2,1),
  writing_feedback TEXT,             -- JSON-encoded { task1, task2, overallBand, disclaimer } from writingGrader.js
  writing_auto_graded BOOLEAN DEFAULT true,
  -- Reading/Listening only: the full question-by-question breakdown so a
  -- student can review exactly what they answered, not just the band. Set by
  -- /api/mock/submit.js from the userAnswers the practice page already
  -- computes client-side for its own on-page review mode - this just persists
  -- the same data server-side instead of leaving it stranded in localStorage.
  -- JSON array of { num, type, userAnswer, correctAnswer, isCorrect }.
  correct_count INT,                 -- e.g. 32 (out of total_questions)
  total_questions INT,               -- e.g. 40
  answer_review JSONB,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Run these commands in your Supabase SQL Editor if the table already exists:
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task1 TEXT;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task2 TEXT;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_band NUMERIC(2,1);
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task1_band NUMERIC(2,1);
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_task2_band NUMERIC(2,1);
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_feedback TEXT;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS writing_auto_graded BOOLEAN DEFAULT true;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS correct_count INT;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS total_questions INT;
-- ALTER TABLE mock_history ADD COLUMN IF NOT EXISTS answer_review JSONB;

-- 4. Speaking Grades Table (Manual recordings and grades from 1-on-1 grader)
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
  audio_url TEXT,                   -- Optional link to file storage
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Payment Orders Table (real eSewa/Khalti transactions - audit trail +
-- source of truth for what a consultancy actually paid for. Never trust a
-- client-reported amount or "success" flag - the /api/payment/* serverless
-- functions write and update these rows only after independently verifying
-- the transaction with eSewa/Khalti's own server-side status/lookup APIs.)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_uuid TEXT UNIQUE NOT NULL,   -- our own idempotency key (esewa transaction_uuid / khalti purchase_order_id / manual-<random> for QR orders)
  gateway TEXT NOT NULL,                   -- 'esewa' | 'khalti' | 'esewa-manual' | 'khalti-manual'
  gateway_ref TEXT,                        -- esewa ref_id / khalti pidx+transaction_id, filled in on verify
  plan_name TEXT NOT NULL,                 -- 'Starter', 'Growth', 'Enterprise'
  duration_days INT NOT NULL,              -- 30, 90, 365
  amount NUMERIC(10,2) NOT NULL,           -- computed server-side from PLAN_PRICES, never from client input
  consultancy_name TEXT NOT NULL,
  consultancy_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' | 'paid' | 'failed' | 'pending_review' | 'rejected'
  -- Filled in only for '-manual' gateway orders: a consultancy scans a
  -- personal eSewa/Khalti QR, pays directly, then self-reports what they
  -- paid with so the owner can cross-check it against their own wallet
  -- activity before approving. This is a stopgap until a real merchant
  -- account exists (see /api/payment/manual-submit.js) - there is no
  -- automated verification here, unlike the real gateway flow above.
  reference_id TEXT,
  payer_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified_at TIMESTAMP WITH TIME ZONE
);

-- Run this in your Supabase SQL Editor if `orders` already exists without it:
-- ALTER TABLE orders ADD COLUMN IF NOT EXISTS gateway_ref TEXT;
-- ALTER TABLE orders ADD COLUMN IF NOT EXISTS reference_id TEXT;
-- ALTER TABLE orders ADD COLUMN IF NOT EXISTS payer_phone TEXT;

-- 6. Standalone Task 2 Writing Practice Submissions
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

-- 7. 7-Day Free Trial Claims (anti-multi-account ledger, server-only)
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
