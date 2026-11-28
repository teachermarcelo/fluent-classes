-- ============================================================================
-- FLUENT IMMERSION — Complete Supabase PostgreSQL Schema & RLS Policies
-- 26 Relational Tables + Indexes + Foreign Keys + Row Level Security (RLS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Helper: check if current authenticated user is an administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  avatar_url text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'guardian', 'admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  current_level text NOT NULL DEFAULT 'A1' CHECK (current_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  unlocked_levels text[] NOT NULL DEFAULT ARRAY['A1'],
  placement_level text,
  placement_score integer,
  xp_points integer NOT NULL DEFAULT 0,
  streak_days integer NOT NULL DEFAULT 0,
  weekly_goal_minutes integer NOT NULL DEFAULT 150,
  last_study_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. GUARDIANS
CREATE TABLE IF NOT EXISTS public.guardians (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  pin_hash text NOT NULL,
  lgpd_consent_accepted boolean NOT NULL DEFAULT false,
  lgpd_consent_at timestamptz,
  lgpd_consent_ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. CHILD PROFILES (LGPD protected, linked exclusively to guardian)
CREATE TABLE IF NOT EXISTS public.child_profiles (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  guardian_id uuid NOT NULL REFERENCES public.guardians(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_theme text NOT NULL DEFAULT 'astronaut',
  age_group text NOT NULL DEFAULT '6-8' CHECK (age_group IN ('4-5', '6-8', '9-11')),
  stars_earned integer NOT NULL DEFAULT 0,
  lessons_completed integer NOT NULL DEFAULT 0,
  daily_limit_minutes integer NOT NULL DEFAULT 30,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. COURSES
CREATE TABLE IF NOT EXISTS public.courses (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  subtitle text,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('main_journey', 'business', 'biblical', 'kids')),
  is_published boolean NOT NULL DEFAULT true,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. COURSE LEVELS
CREATE TABLE IF NOT EXISTS public.course_levels (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  cefr_code text NOT NULL,
  title text NOT NULL,
  description text,
  total_lessons integer NOT NULL DEFAULT 60,
  min_pass_score integer NOT NULL DEFAULT 80,
  order_index integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true
);

-- 6. COURSE MODULES
CREATE TABLE IF NOT EXISTS public.course_modules (
  id text PRIMARY KEY,
  level_id text NOT NULL REFERENCES public.course_levels(id) ON DELETE CASCADE,
  module_number integer NOT NULL,
  title text NOT NULL,
  theme text NOT NULL,
  description text,
  is_published boolean NOT NULL DEFAULT true
);

-- 7. LESSONS
CREATE TABLE IF NOT EXISTS public.lessons (
  id text PRIMARY KEY,
  module_id text NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  level_id text NOT NULL REFERENCES public.course_levels(id) ON DELETE CASCADE,
  lesson_number integer NOT NULL,
  title text NOT NULL,
  cefr_code text NOT NULL,
  grammar_topic text NOT NULL,
  estimated_minutes integer NOT NULL DEFAULT 25,
  is_free_preview boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. LESSON SECTIONS (15 structured pedagogical sections per lesson)
CREATE TABLE IF NOT EXISTS public.lesson_sections (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  section_order integer NOT NULL,
  section_type text NOT NULL CHECK (section_type IN (
    'introduction', 'objectives', 'warm_up', 'vocabulary_lab', 'vocabulary_pronunciation',
    'reading_practice', 'listening_practice', 'grammar_explanation', 'grammar_exercises',
    'speaking_practice', 'writing_practice', 'interactive_activities', 'lesson_quiz',
    'lesson_summary', 'lesson_completion'
  )),
  title text NOT NULL,
  content_json jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- 9. VOCABULARY ITEMS
CREATE TABLE IF NOT EXISTS public.vocabulary_items (
  id text PRIMARY KEY,
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  cefr_code text NOT NULL,
  word text NOT NULL,
  translation_pt text NOT NULL,
  ipa text NOT NULL,
  part_of_speech text NOT NULL,
  example_en text NOT NULL,
  example_pt text NOT NULL,
  audio_url text
);

-- 10. LEARNING ACTIVITIES
CREATE TABLE IF NOT EXISTS public.learning_activities (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  prompt text NOT NULL,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- 11. QUESTIONS
CREATE TABLE IF NOT EXISTS public.questions (
  id text PRIMARY KEY,
  lesson_id text REFERENCES public.lessons(id) ON DELETE SET NULL,
  level_id text REFERENCES public.course_levels(id) ON DELETE CASCADE,
  skill text NOT NULL CHECK (skill IN ('vocabulary', 'grammar', 'reading', 'listening', 'writing')),
  format text NOT NULL CHECK (format IN (
    'multiple_choice', 'true_false', 'fill_blank', 'matching',
    'sentence_ordering', 'listening', 'reading', 'short_answer', 'writing_task'
  )),
  prompt text NOT NULL,
  options_json jsonb,
  correct_answer text NOT NULL,
  explanation_pt text NOT NULL,
  topic_tag text NOT NULL
);

-- 12. EXAMS
CREATE TABLE IF NOT EXISTS public.exams (
  id text PRIMARY KEY,
  level_id text NOT NULL REFERENCES public.course_levels(id) ON DELETE CASCADE,
  exam_type text NOT NULL CHECK (exam_type IN ('placement', 'module_review', 'level_final')),
  title text NOT NULL,
  description text,
  passing_score integer NOT NULL DEFAULT 80,
  question_count integer NOT NULL DEFAULT 40,
  time_limit_minutes integer NOT NULL DEFAULT 60,
  is_published boolean NOT NULL DEFAULT true
);

-- 13. EXAM QUESTIONS
CREATE TABLE IF NOT EXISTS public.exam_questions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id text NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  order_index integer NOT NULL,
  weight numeric(4,2) NOT NULL DEFAULT 1.0
);

-- 14. EXAM ATTEMPTS
CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exam_id text NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  score_percent numeric(5,2) NOT NULL,
  correct_count integer NOT NULL,
  total_questions integer NOT NULL,
  passed boolean NOT NULL DEFAULT false,
  weak_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  skill_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NOT NULL DEFAULT now()
);

-- 15. EXAM ANSWERS
CREATE TABLE IF NOT EXISTS public.exam_answers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id uuid NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
  question_id text NOT NULL,
  student_answer text,
  is_correct boolean NOT NULL DEFAULT false,
  points_awarded numeric(4,2) NOT NULL DEFAULT 0
);

-- 16. LESSON PROGRESS
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  child_profile_id uuid REFERENCES public.child_profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_steps integer[] NOT NULL DEFAULT '{}',
  current_step integer NOT NULL DEFAULT 1,
  quiz_score integer,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- 17. VOCABULARY PROGRESS (Spaced Repetition System — SM-2)
CREATE TABLE IF NOT EXISTS public.vocabulary_progress (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocab_id text NOT NULL,
  word text NOT NULL,
  status text NOT NULL DEFAULT 'learning' CHECK (status IN ('new', 'learning', 'mastered')),
  ease_factor numeric(4,2) NOT NULL DEFAULT 2.50,
  interval_days integer NOT NULL DEFAULT 1,
  repetitions integer NOT NULL DEFAULT 0,
  next_review_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, vocab_id)
);

-- 18. STUDY SESSIONS
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  reference_id text,
  duration_minutes integer NOT NULL DEFAULT 5,
  xp_earned integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 19. ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS public.achievements (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  xp_reward integer NOT NULL DEFAULT 50,
  icon_name text NOT NULL
);

-- 20. STUDENT ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS public.student_achievements (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- 21. CERTIFICATES
CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  course_name text NOT NULL,
  cefr_level text NOT NULL,
  workload_hours integer NOT NULL DEFAULT 60,
  exam_score numeric(5,2) NOT NULL,
  verification_code text NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now()
);

-- 22. SUBSCRIPTIONS (Mercado Pago Recurring Preapproval)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'mercadopago',
  mp_preapproval_id text UNIQUE,
  plan_name text NOT NULL DEFAULT 'FLUENT IMMERSION MEMBERSHIP',
  price_brl numeric(10,2) NOT NULL DEFAULT 19.90,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'authorized', 'active', 'past_due', 'paused', 'cancelled')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  grace_period_ends_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 23. PAYMENT TRANSACTIONS (Idempotent via mp_event_id / mp_payment_id)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mp_payment_id text UNIQUE,
  mp_event_id text UNIQUE,
  amount_brl numeric(10,2) NOT NULL DEFAULT 19.90,
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'refunded')),
  raw_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 24. AI USAGE
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature text NOT NULL,
  prompt_excerpt text,
  tokens_estimated integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 25. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 26. ADMIN SETTINGS
CREATE TABLE IF NOT EXISTS public.admin_settings (
  key text PRIMARY KEY,
  value_json jsonb NOT NULL,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON public.lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_vocab_progress_review ON public.vocabulary_progress(user_id, next_review_at);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON public.exam_attempts(user_id, exam_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON public.study_sessions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_certificates_code ON public.certificates(verification_code);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_day ON public.ai_usage(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.payment_transactions(user_id, created_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — STRICT STUDENT & GUARDIAN ISOLATION
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.child_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: own profile or admin
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK ((auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())) OR public.is_admin());

-- Guardians & Child Profiles: strictly linked guardian or admin
CREATE POLICY "guardians_own" ON public.guardians FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "child_profiles_guardian" ON public.child_profiles FOR ALL USING (
  EXISTS (SELECT 1 FROM public.guardians g WHERE g.id = child_profiles.guardian_id AND g.user_id = auth.uid())
  OR public.is_admin()
);

-- Public Catalog Read (Published Content) / Admin Write
CREATE POLICY "courses_read" ON public.courses FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "courses_admin_write" ON public.courses FOR ALL USING (public.is_admin());
CREATE POLICY "levels_read" ON public.course_levels FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "levels_admin_write" ON public.course_levels FOR ALL USING (public.is_admin());
CREATE POLICY "modules_read" ON public.course_modules FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "modules_admin_write" ON public.course_modules FOR ALL USING (public.is_admin());
CREATE POLICY "lessons_read" ON public.lessons FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "lessons_admin_write" ON public.lessons FOR ALL USING (public.is_admin());
CREATE POLICY "sections_read" ON public.lesson_sections FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "sections_admin_write" ON public.lesson_sections FOR ALL USING (public.is_admin());
CREATE POLICY "vocab_read" ON public.vocabulary_items FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "vocab_admin_write" ON public.vocabulary_items FOR ALL USING (public.is_admin());
CREATE POLICY "activities_read" ON public.learning_activities FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "activities_admin_write" ON public.learning_activities FOR ALL USING (public.is_admin());
CREATE POLICY "questions_read" ON public.questions FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "questions_admin_write" ON public.questions FOR ALL USING (public.is_admin());
CREATE POLICY "exams_read" ON public.exams FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "exams_admin_write" ON public.exams FOR ALL USING (public.is_admin());
CREATE POLICY "exam_questions_read" ON public.exam_questions FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "exam_questions_admin_write" ON public.exam_questions FOR ALL USING (public.is_admin());
CREATE POLICY "achievements_read" ON public.achievements FOR SELECT USING (true);
CREATE POLICY "achievements_admin_write" ON public.achievements FOR ALL USING (public.is_admin());

-- Private Student Progress & Attempts: strict auth.uid() = user_id isolation
CREATE POLICY "lesson_progress_own" ON public.lesson_progress FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "vocab_progress_own" ON public.vocabulary_progress FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "study_sessions_own" ON public.study_sessions FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "student_achievements_own" ON public.student_achievements FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "exam_attempts_own" ON public.exam_attempts FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "exam_answers_own" ON public.exam_answers FOR ALL USING (
  EXISTS (SELECT 1 FROM public.exam_attempts a WHERE a.id = exam_answers.attempt_id AND a.user_id = auth.uid())
  OR public.is_admin()
);

-- Certificates: public verification by code (SELECT), insert/manage only via server/admin
CREATE POLICY "certificates_public_verify" ON public.certificates FOR SELECT USING (true);
CREATE POLICY "certificates_admin_write" ON public.certificates FOR ALL USING (public.is_admin());

-- Subscriptions & Payments: read-only for own user; mutations ONLY via server service_role / webhook
CREATE POLICY "subscriptions_read_own" ON public.subscriptions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "transactions_read_own" ON public.payment_transactions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- AI Usage & Notifications
CREATE POLICY "ai_usage_own" ON public.ai_usage FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "notifications_own" ON public.notifications FOR ALL USING (auth.uid() = user_id OR public.is_admin());

-- Admin Settings
CREATE POLICY "admin_settings_read" ON public.admin_settings FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());
CREATE POLICY "admin_settings_write" ON public.admin_settings FOR ALL USING (public.is_admin());

-- Default Admin Settings Seed
INSERT INTO public.admin_settings (key, value_json) VALUES
  ('min_exam_pass_score', '{"value": 80}'::jsonb),
  ('ai_daily_limit', '{"value": 30}'::jsonb),
  ('subscription_grace_days', '{"value": 3}'::jsonb),
  ('placement_unlocks_level', '{"value": false}'::jsonb),
  ('membership_price_brl', '{"value": 19.90}'::jsonb)
ON CONFLICT (key) DO NOTHING;
