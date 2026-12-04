import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { type NextFunction, type Request, type Response } from 'express';
import Database from 'better-sqlite3';
import { GoogleGenAI } from '@google/genai';
import type { CEFRLevel } from './src/types/lms.ts';
import {
  PLACEMENT_TEST,
  getLevelFinalExam,
  gradeQuestionAnswer,
  recommendLevelFromPlacement,
} from './src/data/curriculum/exams.ts';
import { calculateNextSM2 } from './src/data/curriculum/lessonEngine.ts';

function resolveServerPort(): number {
  const idx = process.argv.findIndex((arg) => arg === '--port' || arg === '-p');
  if (idx >= 0 && process.argv[idx + 1]) {
    const cliPort = Number(process.argv[idx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  const eqArg = process.argv.find((arg) => arg.startsWith('--port='));
  if (eqArg) {
    const cliPort = Number(eqArg.slice('--port='.length));
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  return Number(process.env.PORT || 3000);
}

const PORT = resolveServerPort();
const VERCEL_AUTO_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : '';
const APP_URL = (process.env.APP_URL || VERCEL_AUTO_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

const BOOTSTRAP_ADMIN_EMAIL = 'marcellospropaganda@gmail.com';

interface FirebaseAppletConfig {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

let firebaseAppletConfig: FirebaseAppletConfig | null = null;
try {
  const fbConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(fbConfigPath)) {
    firebaseAppletConfig = JSON.parse(fs.readFileSync(fbConfigPath, 'utf-8')) as FirebaseAppletConfig;
  }
} catch {
  firebaseAppletConfig = null;
}

// ============================================================================
// SERVER SESSION & PAYMENT CACHE (Synchronized with Firebase Cloud Firestore)
// ============================================================================
const dataDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'fluent-immersion-data')
  : path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const db = new Database(path.join(dataDir, 'fluent_immersion.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'student',
    status TEXT NOT NULL DEFAULT 'active',
    current_level TEXT NOT NULL DEFAULT 'A1',
    unlocked_levels TEXT NOT NULL DEFAULT '["A1"]',
    placement_level TEXT,
    placement_score INTEGER,
    xp_points INTEGER NOT NULL DEFAULT 0,
    streak_days INTEGER NOT NULL DEFAULT 1,
    weekly_goal_minutes INTEGER NOT NULL DEFAULT 150,
    last_study_date TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS guardians (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    pin_hash TEXT NOT NULL,
    lgpd_consent_accepted INTEGER NOT NULL DEFAULT 0,
    lgpd_consent_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS child_profiles (
    id TEXT PRIMARY KEY,
    guardian_id TEXT NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    avatar_theme TEXT NOT NULL DEFAULT 'astronaut',
    age_group TEXT NOT NULL DEFAULT '6-8',
    stars_earned INTEGER NOT NULL DEFAULT 0,
    lessons_completed INTEGER NOT NULL DEFAULT 0,
    daily_limit_minutes INTEGER NOT NULL DEFAULT 30,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS custom_lessons (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL,
    level_id TEXT NOT NULL,
    module_number INTEGER NOT NULL DEFAULT 1,
    lesson_number INTEGER NOT NULL DEFAULT 61,
    title TEXT NOT NULL,
    cefr TEXT NOT NULL DEFAULT 'A1',
    theme TEXT NOT NULL,
    grammar_topic TEXT NOT NULL,
    grammar_formula TEXT NOT NULL,
    grammar_note_pt TEXT NOT NULL,
    reading_headline TEXT NOT NULL,
    reading_text TEXT NOT NULL,
    reading_pt TEXT NOT NULL,
    listening_dialogue TEXT NOT NULL,
    writing_prompt_pt TEXT NOT NULL,
    focus_vocab_json TEXT NOT NULL,
    is_published INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lesson_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    completed_steps TEXT NOT NULL DEFAULT '[]',
    current_step INTEGER NOT NULL DEFAULT 1,
    quiz_score INTEGER,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, lesson_id)
  );

  CREATE TABLE IF NOT EXISTS vocabulary_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vocab_id TEXT NOT NULL,
    word TEXT NOT NULL,
    translation_pt TEXT NOT NULL DEFAULT '',
    cefr TEXT NOT NULL DEFAULT 'A1',
    status TEXT NOT NULL DEFAULT 'learning',
    ease_factor REAL NOT NULL DEFAULT 2.5,
    interval_days INTEGER NOT NULL DEFAULT 1,
    repetitions INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(user_id, vocab_id)
  );

  CREATE TABLE IF NOT EXISTS exam_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exam_id TEXT NOT NULL,
    level_code TEXT NOT NULL,
    exam_title TEXT NOT NULL,
    score_percent REAL NOT NULL,
    correct_count INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    passed INTEGER NOT NULL DEFAULT 0,
    weak_topics TEXT NOT NULL DEFAULT '[]',
    skill_breakdown TEXT NOT NULL DEFAULT '{}',
    completed_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS exam_answers (
    id TEXT PRIMARY KEY,
    attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    student_answer TEXT,
    is_correct INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS study_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    reference_id TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 10,
    xp_earned INTEGER NOT NULL DEFAULT 20,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    xp_reward INTEGER NOT NULL DEFAULT 50
  );

  CREATE TABLE IF NOT EXISTS student_achievements (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    unlocked_at TEXT NOT NULL,
    UNIQUE(user_id, achievement_id)
  );

  CREATE TABLE IF NOT EXISTS certificates (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    course_name TEXT NOT NULL,
    cefr_level TEXT NOT NULL,
    workload_hours INTEGER NOT NULL DEFAULT 60,
    exam_score REAL NOT NULL,
    verification_code TEXT NOT NULL UNIQUE,
    issued_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL DEFAULT 'mercadopago',
    mp_preapproval_id TEXT UNIQUE,
    plan_name TEXT NOT NULL DEFAULT 'FLUENT IMMERSION MEMBERSHIP',
    price_brl REAL NOT NULL DEFAULT 29.90,
    status TEXT NOT NULL DEFAULT 'none',
    current_period_start TEXT,
    current_period_end TEXT,
    grace_period_ends_at TEXT,
    cancelled_at TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payment_transactions (
    id TEXT PRIMARY KEY,
    subscription_id TEXT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mp_payment_id TEXT UNIQUE,
    mp_event_id TEXT UNIQUE,
    amount_brl REAL NOT NULL DEFAULT 29.90,
    currency TEXT NOT NULL DEFAULT 'BRL',
    status TEXT NOT NULL DEFAULT 'pending',
    raw_payload TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ai_usage (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    feature TEXT NOT NULL,
    prompt_excerpt TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

// Safe additive migrations for rich creator lessons (video, YouTube, audio, transcription, HTML, materials)
const customLessonCols = (
  db.prepare('PRAGMA table_info(custom_lessons)').all() as { name: string }[]
).map((c) => c.name);
const additiveCustomCols: [string, string][] = [
  ['category', "TEXT NOT NULL DEFAULT 'main_journey'"],
  ['video_url', "TEXT NOT NULL DEFAULT ''"],
  ['youtube_url', "TEXT NOT NULL DEFAULT ''"],
  ['audio_url', "TEXT NOT NULL DEFAULT ''"],
  ['transcription', "TEXT NOT NULL DEFAULT ''"],
  ['html_content', "TEXT NOT NULL DEFAULT ''"],
  ['materials_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['objectives_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['is_free_preview', 'INTEGER NOT NULL DEFAULT 0'],
  ['section_order_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['hidden_sections_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['speaking_json', "TEXT NOT NULL DEFAULT 'null'"],
  ['exercises_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['writing_model_answer', "TEXT NOT NULL DEFAULT ''"],
  ['section_html_json', "TEXT NOT NULL DEFAULT '{}'"],
  ['tts_audios_json', "TEXT NOT NULL DEFAULT '[]'"],
];
for (const [col, def] of additiveCustomCols) {
  if (!customLessonCols.includes(col)) {
    db.exec(`ALTER TABLE custom_lessons ADD COLUMN ${col} ${def}`);
  }
}

// Additive migration for best_streak_days on users table
const userTableCols = (
  db.prepare('PRAGMA table_info(users)').all() as { name: string }[]
).map((c) => c.name);
if (!userTableCols.includes('best_streak_days')) {
  db.exec('ALTER TABLE users ADD COLUMN best_streak_days INTEGER NOT NULL DEFAULT 1');
}

// Resolve session signing secret:
// 1) Explicit process.env.SESSION_SECRET always wins.
// 2) Otherwise derive a stable 256-bit key via HMAC from configured server-side env secrets
//    so stateless serverless containers (e.g. Vercel) verify tokens consistently across cold starts.
// 3) Final fallback: persist a random 32-byte key in SQLite for local dev restarts.
function resolveSessionSecret(): string {
  const envSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSecret.length >= 16) return envSecret;

  const stableSeeds = [
    process.env.MERCADOPAGO_WEBHOOK_SECRET,
    process.env.MERCADOPAGO_ACCESS_TOKEN,
    process.env.GEMINI_API_KEY,
    process.env.VERCEL_PROJECT_ID,
  ]
    .map((v) => (v || '').trim())
    .filter((v) => v.length >= 8);

  if (stableSeeds.length > 0) {
    return crypto
      .createHmac('sha256', 'fluent-immersion-session-signing-v1')
      .update(stableSeeds.join('|'))
      .digest('hex');
  }

  const existing = db
    .prepare("SELECT value_json FROM admin_settings WHERE key = 'internal_session_secret'")
    .get() as { value_json: string } | undefined;
  if (existing?.value_json) {
    try {
      const parsed = String(JSON.parse(existing.value_json) || '');
      if (parsed.length >= 32) return parsed;
    } catch {
      // fall through and regenerate
    }
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT INTO admin_settings (key, value_json, updated_at) VALUES ('internal_session_secret', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
  ).run(JSON.stringify(generated), new Date().toISOString());
  return generated;
}

const SESSION_SECRET = resolveSessionSecret();

// ============================================================================
// CRYPTO & AUTH HELPERS
// ============================================================================
function hashSecret(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifySecret(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface SessionTokenPayload {
  userId: string;
  role: string;
  email?: string;
  fullName?: string;
}

// Long-lived session (365 days) so students stay logged in across refreshes until they explicitly sign out
const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;

function signToken(payload: SessionTokenPayload): string {
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return {
      userId: String(parsed.userId || ''),
      role: String(parsed.role || 'student'),
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : undefined,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// SEED DEFAULT ACHIEVEMENTS, ADMIN SETTINGS & INITIAL ADMIN ACCOUNT
// ============================================================================
function seedDefaults() {
  const now = new Date().toISOString();
  const settingsSeed: [string, unknown][] = [
    ['min_exam_pass_score', 60],
    ['ai_daily_limit', 30],
    ['subscription_grace_days', 3],
    ['placement_unlocks_level', false],
    ['membership_price_brl', 29.9],
  ];
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO admin_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
  );
  for (const [k, v] of settingsSeed) {
    insertSetting.run(k, JSON.stringify(v), now);
  }
  // Migrate previous defaults to updated business rules (R$ 29,90/mês and 60% certificate pass score)
  db.prepare(
    "UPDATE admin_settings SET value_json = '29.9', updated_at = ? WHERE key = 'membership_price_brl' AND value_json IN ('19.9', '19.90')"
  ).run(now);
  db.prepare(
    "UPDATE admin_settings SET value_json = '60', updated_at = ? WHERE key = 'min_exam_pass_score' AND value_json = '80'"
  ).run(now);
  db.prepare(
    "UPDATE subscriptions SET price_brl = 29.90, updated_at = ? WHERE status IN ('none', 'pending') AND price_brl = 19.9"
  ).run(now);

  const achievementsSeed = [
    ['ach-first-lesson', 'FIRST_LESSON', 'Primeira Aula Concluída', 'Concluiu sua primeira aula completa de 15 etapas.', 50],
    ['ach-5-lessons', 'FIVE_LESSONS', 'Ritmo Consistente', 'Completou 5 aulas estruturadas na plataforma.', 120],
    ['ach-placement', 'PLACEMENT_DONE', 'Mapa Diagnosticado', 'Realizou o Teste de Nivelamento CEFR.', 80],
    ['ach-vocab-10', 'VOCAB_10', 'Léxico em Expansão', 'Praticou 10 ou mais palavras no Vocabulary Lab (SRS).', 90],
    ['ach-exam-pass', 'LEVEL_MASTER', 'Aprovação Acadêmica (60%+)', 'Aprovado em uma Avaliação Final de Nível CEFR.', 300],
    ['ach-certificate', 'CERTIFIED', 'Certificado Verificável', 'Emitiu seu certificado digital oficial da Fluent Immersion.', 250],
    ['ach-ai-study', 'AI_CURIOSITY', 'Mente Curiosa', 'Utilizou o Assistente de IA para aprofundar gramática ou escrita.', 60],
    ['ach-guardian', 'KIDS_GUARDIAN', 'Família Bilíngue', 'Configurou o ambiente seguro Kids English com consentimento LGPD.', 100],
    ['ach-streak-3', 'STREAK_3', 'Foco de 3 Dias', 'Estudou 3 dias seguidos mantendo sua sequência ativa.', 50],
    ['ach-streak-7', 'STREAK_7', 'Semana Invicta (7 Dias)', 'Manteve 7 dias consecutivos de estudo no inglês.', 150],
    ['ach-streak-14', 'STREAK_14', 'Hábito de Ferro (14 Dias)', 'Alcançou 14 dias seguidos de consistência diária.', 300],
    ['ach-streak-30', 'STREAK_30', 'Mestre da Consistência (30 Dias)', 'Completou 30 dias seguidos estudando na plataforma.', 600],
  ];
  const insertAch = db.prepare(
    'INSERT OR IGNORE INTO achievements (id, code, title, description, xp_reward) VALUES (?, ?, ?, ?, ?)'
  );
  for (const row of achievementsSeed) {
    insertAch.run(...row);
  }

  // Primary Creator (Admin) account — password hashed via scrypt, configurable via env or Admin > Segurança
  const creatorEmail = BOOTSTRAP_ADMIN_EMAIL;
  const initialAdminPass = process.env.ADMIN_INITIAL_PASSWORD || '123456';
  const existingCreator = db.prepare('SELECT id FROM users WHERE email = ?').get(creatorEmail) as { id: string } | undefined;
  if (!existingCreator) {
    const creatorId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, status, current_level, unlocked_levels, xp_points, streak_days, created_at)
       VALUES (?, ?, ?, ?, 'admin', 'active', 'C2', '["A1","A2","B1","B2","C1","C2"]', 4200, 14, ?)`
    ).run(creatorId, creatorEmail, hashSecret(initialAdminPass), 'Teacher Marcelo (Criador)', now);
    db.prepare(
      `INSERT OR IGNORE INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
       VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, 'active', ?)`
    ).run(crypto.randomUUID(), creatorId, now);
  } else {
    db.prepare(
      `UPDATE users SET role = 'admin', unlocked_levels = '["A1","A2","B1","B2","C1","C2"]' WHERE id = ?`
    ).run(existingCreator.id);
  }

  // Dedicated Student test account (gestorpaid@gmail.com)
  const testStudentEmail = 'gestorpaid@gmail.com';
  const existingStudent = db.prepare('SELECT id FROM users WHERE email = ?').get(testStudentEmail) as { id: string } | undefined;
  if (!existingStudent) {
    const stId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, status, current_level, unlocked_levels, xp_points, streak_days, created_at)
       VALUES (?, ?, ?, ?, 'student', 'active', 'A1', '["A1"]', 50, 1, ?)`
    ).run(stId, testStudentEmail, hashSecret(initialAdminPass), 'Gestor Aluno', now);
    db.prepare(
      `INSERT OR IGNORE INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
       VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, 'none', ?)`
    ).run(crypto.randomUUID(), stId, now);
  }
}

seedDefaults();

function getAdminSettingsObject() {
  const rows = db.prepare('SELECT key, value_json FROM admin_settings').all() as { key: string; value_json: string }[];
  const map: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      map[r.key] = JSON.parse(r.value_json);
    } catch {
      map[r.key] = r.value_json;
    }
  }
  const moduleOrdersRaw = map.module_orders;
  const moduleOrders: Record<string, string[]> = {};
  if (moduleOrdersRaw && typeof moduleOrdersRaw === 'object' && !Array.isArray(moduleOrdersRaw)) {
    for (const [k, v] of Object.entries(moduleOrdersRaw as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        moduleOrders[String(k)] = v.map(String).filter(Boolean).slice(0, 50);
      }
    }
  }
  return {
    minExamPassScore: Number(map.min_exam_pass_score ?? 60),
    aiDailyLimit: Number(map.ai_daily_limit ?? 30),
    subscriptionGraceDays: Number(map.subscription_grace_days ?? 3),
    placementUnlocksLevel: Boolean(map.placement_unlocks_level ?? false),
    membershipPriceBrl: Number(map.membership_price_brl ?? 29.9),
    moduleOrders,
  };
}

function awardAchievement(userId: string, code: string) {
  const ach = db.prepare('SELECT id, xp_reward FROM achievements WHERE code = ?').get(code) as
    | { id: string; xp_reward: number }
    | undefined;
  if (!ach) return;
  const existing = db
    .prepare('SELECT id FROM student_achievements WHERE user_id = ? AND achievement_id = ?')
    .get(userId, ach.id);
  if (!existing) {
    db.prepare(
      'INSERT INTO student_achievements (id, user_id, achievement_id, unlocked_at) VALUES (?, ?, ?, ?)'
    ).run(crypto.randomUUID(), userId, ach.id, new Date().toISOString());
    db.prepare('UPDATE users SET xp_points = xp_points + ? WHERE id = ?').run(ach.xp_reward, userId);
  }
}

function updateStreak(userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const row = db
    .prepare('SELECT last_study_date, streak_days, best_streak_days FROM users WHERE id = ?')
    .get(userId) as
    | { last_study_date: string | null; streak_days: number; best_streak_days?: number }
    | undefined;
  if (!row) return;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let nextStreak = Number(row.streak_days || 0);
  if (row.last_study_date !== today) {
    nextStreak = row.last_study_date === yesterday ? nextStreak + 1 : 1;
  } else if (nextStreak < 1) {
    nextStreak = 1;
  }
  const bestStreak = Math.max(Number(row.best_streak_days || 1), nextStreak);
  db.prepare('UPDATE users SET last_study_date = ?, streak_days = ?, best_streak_days = ? WHERE id = ?').run(
    today,
    nextStreak,
    bestStreak,
    userId
  );
  if (nextStreak >= 3) awardAchievement(userId, 'STREAK_3');
  if (nextStreak >= 7) awardAchievement(userId, 'STREAK_7');
  if (nextStreak >= 14) awardAchievement(userId, 'STREAK_14');
  if (nextStreak >= 30) awardAchievement(userId, 'STREAK_30');
}

function computeXpLevelInfo(totalXp: number) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let floorXp = 0;
  let stepXp = 200;
  while (safeXp >= floorXp + stepXp && level < 99) {
    floorXp += stepXp;
    level += 1;
    stepXp = 200 + (level - 1) * 75;
  }
  const xpIntoLevel = safeXp - floorXp;
  const xpForNextLevel = stepXp;
  const xpProgressPct = Math.min(100, Math.round((xpIntoLevel / Math.max(1, xpForNextLevel)) * 100));

  const xpTitle =
    level >= 20
      ? 'Embaixador Global'
      : level >= 12
        ? 'Mestre da Fluência'
        : level >= 7
          ? 'Estrategista do Inglês'
          : level >= 4
            ? 'Comunicador Constante'
            : level >= 2
              ? 'Explorador Bilíngue'
              : 'Iniciante Dedicado';

  return { level, xpTitle, xpIntoLevel, xpForNextLevel, xpProgressPct };
}

function buildGamificationSummary(userId: string, userRow: Record<string, unknown>) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const xpPoints = Number(userRow.xp_points || 0);
  const rawStreak = Number(userRow.streak_days || 0);
  const lastStudyDate = userRow.last_study_date ? String(userRow.last_study_date).slice(0, 10) : null;
  const isStreakAlive = lastStudyDate === today || lastStudyDate === yesterday;
  const effectiveStreak = lastStudyDate ? (isStreakAlive ? Math.max(1, rawStreak) : 0) : rawStreak;
  const bestStreakDays = Math.max(Number(userRow.best_streak_days || 1), rawStreak, effectiveStreak);

  const recentSessions = db
    .prepare(
      "SELECT activity_type, xp_earned, created_at FROM study_sessions WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC"
    )
    .all(userId, new Date(Date.now() - 8 * 86400000).toISOString()) as {
    activity_type: string;
    xp_earned: number;
    created_at: string;
  }[];

  const xpByDay = new Map<string, number>();
  let dailyCheckInClaimed = false;
  for (const s of recentSessions) {
    const dayKey = String(s.created_at || '').slice(0, 10);
    xpByDay.set(dayKey, (xpByDay.get(dayKey) || 0) + Number(s.xp_earned || 0));
    if (dayKey === today && s.activity_type === 'daily_checkin') {
      dailyCheckInClaimed = true;
    }
  }

  const weekdayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const dt = new Date(Date.now() - (6 - idx) * 86400000);
    const dateStr = dt.toISOString().slice(0, 10);
    const xpEarned = xpByDay.get(dateStr) || 0;
    const isToday = dateStr === today;
    const active = xpEarned > 0 || (isToday && lastStudyDate === today);
    return {
      date: dateStr,
      weekdayShort: weekdayLabels[dt.getUTCDay()],
      isToday,
      active,
      xpEarned,
    };
  });

  const xpToday = xpByDay.get(today) || 0;
  const dailyXpGoal = 100;
  const studiedToday = lastStudyDate === today || xpToday > 0;
  const levelInfo = computeXpLevelInfo(xpPoints);

  return {
    xpPoints,
    xpLevel: levelInfo.level,
    xpTitle: levelInfo.xpTitle,
    xpIntoLevel: levelInfo.xpIntoLevel,
    xpForNextLevel: levelInfo.xpForNextLevel,
    xpProgressPct: levelInfo.xpProgressPct,
    xpToday,
    dailyXpGoal,
    streakDays: effectiveStreak,
    bestStreakDays,
    studiedToday,
    dailyCheckInClaimed,
    last7Days,
  };
}

interface AuthedRequest extends Request {
  authUser?: {
    id: string;
    email: string;
    role: string;
    status: string;
    full_name: string;
    current_level: string;
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sessão não autenticada. Faça login para continuar.' });
    return;
  }
  const decoded = verifyToken(header.slice(7));
  if (!decoded) {
    res.status(401).json({ error: 'Token expirado ou inválido. Faça login novamente.' });
    return;
  }
  let user = db
    .prepare('SELECT id, email, role, status, full_name, current_level FROM users WHERE id = ?')
    .get(decoded.userId) as AuthedRequest['authUser'] | undefined;

  // Serverless cold-start resilience: if the HMAC-signed token is valid but ephemeral /tmp SQLite
  // reset, resolve by email or re-hydrate the authenticated user row so the user stays logged in.
  if (!user && decoded.email) {
    const normalizedEmail = decoded.email.trim().toLowerCase();
    user = db
      .prepare('SELECT id, email, role, status, full_name, current_level FROM users WHERE email = ?')
      .get(normalizedEmail) as AuthedRequest['authUser'] | undefined;

    if (!user && decoded.userId) {
      const now = new Date().toISOString();
      const restoredRole = normalizedEmail === BOOTSTRAP_ADMIN_EMAIL ? 'admin' : 'student';
      const restoredName = (decoded.fullName || normalizedEmail.split('@')[0] || 'Aluno').slice(0, 120);
      db.prepare(
        `INSERT OR IGNORE INTO users (
          id, email, password_hash, full_name, role, status, current_level, unlocked_levels,
          xp_points, streak_days, best_streak_days, weekly_goal_minutes, last_study_date, created_at
        ) VALUES (?, ?, ?, ?, ?, 'active', 'A1', ?, 50, 1, 1, 150, ?, ?)`
      ).run(
        decoded.userId,
        normalizedEmail,
        hashSecret(crypto.randomBytes(24).toString('hex')),
        restoredName,
        restoredRole,
        JSON.stringify(restoredRole === 'admin' ? ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] : ['A1']),
        now.slice(0, 10),
        now
      );
      db.prepare(
        `INSERT OR IGNORE INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
         VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, ?, ?)`
      ).run(crypto.randomUUID(), decoded.userId, restoredRole === 'admin' ? 'active' : 'none', now);

      user = db
        .prepare('SELECT id, email, role, status, full_name, current_level FROM users WHERE id = ?')
        .get(decoded.userId) as AuthedRequest['authUser'] | undefined;
    }
  }

  if (!user) {
    res.status(401).json({ error: 'Usuário não encontrado.' });
    return;
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'Esta conta encontra-se suspensa. Contate a administração.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Acesso restrito a administradores.' });
      return;
    }
    next();
  });
}

function mapProfile(row: Record<string, unknown>) {
  let unlocked: CEFRLevel[] = ['A1'];
  try {
    unlocked = JSON.parse(String(row.unlocked_levels || '["A1"]'));
  } catch {
    unlocked = ['A1'];
  }
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    avatarUrl: String(row.avatar_url || ''),
    role: String(row.role),
    status: String(row.status),
    currentLevel: String(row.current_level) as CEFRLevel,
    unlockedLevels: unlocked,
    placementLevel: row.placement_level ? (String(row.placement_level) as CEFRLevel) : null,
    placementScore: row.placement_score !== null && row.placement_score !== undefined ? Number(row.placement_score) : null,
    xpPoints: Number(row.xp_points || 0),
    streakDays: Number(row.streak_days || 0),
    weeklyGoalMinutes: Number(row.weekly_goal_minutes || 150),
    lastStudyDate: row.last_study_date ? String(row.last_study_date) : null,
    createdAt: String(row.created_at),
  };
}

// ============================================================================
// EXPRESS SERVER SETUP
// ============================================================================
export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'FLUENT IMMERSION',
      database: firebaseAppletConfig?.projectId ? 'firebase-firestore' : 'sqlite-local',
      firebaseProjectId: firebaseAppletConfig?.projectId || null,
      firebaseDatabaseId: firebaseAppletConfig?.firestoreDatabaseId || null,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      mercadoPagoConfigured: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
    });
  });

  // ---------------- AUTH ROUTES ----------------
  app.post('/api/auth/register', (req, res) => {
    const { email, password, fullName } = req.body as { email?: string; password?: string; fullName?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (fullName || '').trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
      return;
    }
    if (!cleanName || cleanName.length < 2) {
      res.status(400).json({ error: 'Informe seu nome completo.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'A senha precisa ter pelo menos 6 caracteres.' });
      return;
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (exists) {
      res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, status, current_level, unlocked_levels, xp_points, streak_days, created_at)
       VALUES (?, ?, ?, ?, 'student', 'active', 'A1', '["A1"]', 50, 1, ?)`
    ).run(id, cleanEmail, hashSecret(password), cleanName, now);

    db.prepare(
      `INSERT INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
       VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, 'none', ?)`
    ).run(crypto.randomUUID(), id, now);

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    const token = signToken({
      userId: id,
      role: 'student',
      email: String(row.email || ''),
      fullName: String(row.full_name || ''),
    });
    res.status(201).json({ token, profile: mapProfile(row) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as Record<string, unknown> | undefined;
    if (!row || !verifySecret(password || '', String(row.password_hash))) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }
    if (row.status === 'suspended') {
      res.status(403).json({ error: 'Esta conta foi suspensa pela administração.' });
      return;
    }
    const token = signToken({
      userId: String(row.id),
      role: String(row.role),
      email: String(row.email || ''),
      fullName: String(row.full_name || ''),
    });
    res.json({ token, profile: mapProfile(row) });
  });

  app.post('/api/auth/firebase-google', async (req, res) => {
    const { idToken } = req.body as { idToken?: string };
    if (!idToken || typeof idToken !== 'string' || idToken.length < 20 || idToken.length > 8192) {
      res.status(400).json({ error: 'Token do Firebase inválido ou ausente.' });
      return;
    }
    if (!firebaseAppletConfig?.apiKey) {
      res.status(503).json({ error: 'Configuração do Firebase não encontrada no servidor.' });
      return;
    }

    try {
      const verifyResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseAppletConfig.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );

      if (!verifyResp.ok) {
        res.status(401).json({ error: 'Não foi possível validar sua sessão Google no Firebase.' });
        return;
      }

      const lookupData = (await verifyResp.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
          photoUrl?: string;
          disabled?: boolean;
        }>;
      };

      const fbUser = lookupData.users?.[0];
      if (!fbUser?.localId || !fbUser?.email || fbUser.disabled) {
        res.status(401).json({ error: 'Conta Google inválida ou desativada.' });
        return;
      }
      if (fbUser.emailVerified !== true) {
        res.status(403).json({ error: 'Sua conta Google precisa estar com o e-mail verificado.' });
        return;
      }

      const cleanEmail = fbUser.email.trim().toLowerCase();
      const isBootstrapAdmin = cleanEmail === BOOTSTRAP_ADMIN_EMAIL;
      const displayName = (fbUser.displayName || cleanEmail.split('@')[0] || 'Estudante').trim().slice(0, 120);
      const avatarUrl = typeof fbUser.photoUrl === 'string' ? fbUser.photoUrl.slice(0, 500) : '';
      const now = new Date().toISOString();

      let row = db.prepare('SELECT * FROM users WHERE email = ? OR id = ?').get(cleanEmail, fbUser.localId) as
        | Record<string, unknown>
        | undefined;

      if (!row) {
        const role = isBootstrapAdmin ? 'admin' : 'student';
        const unlocked = isBootstrapAdmin ? '["A1","A2","B1","B2","C1","C2"]' : '["A1"]';
        db.prepare(
          `INSERT INTO users (id, email, password_hash, full_name, avatar_url, role, status, current_level, unlocked_levels, xp_points, streak_days, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 'active', 'A1', ?, 50, 1, ?)`
        ).run(
          fbUser.localId,
          cleanEmail,
          hashSecret(crypto.randomBytes(32).toString('hex')),
          displayName,
          avatarUrl,
          role,
          unlocked,
          now
        );

        db.prepare(
          `INSERT INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
           VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, ?, ?)`
        ).run(crypto.randomUUID(), fbUser.localId, isBootstrapAdmin ? 'active' : 'none', now);

        row = db.prepare('SELECT * FROM users WHERE id = ?').get(fbUser.localId) as Record<string, unknown>;
      } else {
        if (row.status === 'suspended') {
          res.status(403).json({ error: 'Esta conta foi suspensa pela administração.' });
          return;
        }
        const nextRole = isBootstrapAdmin ? 'admin' : String(row.role);
        const nextUnlocked = isBootstrapAdmin ? '["A1","A2","B1","B2","C1","C2"]' : String(row.unlocked_levels);
        const nextAvatar = String(row.avatar_url || '') || avatarUrl;
        db.prepare('UPDATE users SET role = ?, unlocked_levels = ?, avatar_url = ? WHERE id = ?').run(
          nextRole,
          nextUnlocked,
          nextAvatar,
          String(row.id)
        );
        const subExists = db.prepare('SELECT id FROM subscriptions WHERE user_id = ?').get(String(row.id));
        if (!subExists) {
          db.prepare(
            `INSERT INTO subscriptions (id, user_id, plan_name, price_brl, status, updated_at)
             VALUES (?, ?, 'FLUENT IMMERSION MEMBERSHIP', 29.90, ?, ?)`
          ).run(crypto.randomUUID(), String(row.id), isBootstrapAdmin ? 'active' : 'none', now);
        }
        row = db.prepare('SELECT * FROM users WHERE id = ?').get(String(row.id)) as Record<string, unknown>;
      }

      const token = signToken({
        userId: String(row.id),
        role: String(row.role),
        email: String(row.email || ''),
        fullName: String(row.full_name || ''),
      });
      res.json({ token, profile: mapProfile(row) });
    } catch {
      res.status(502).json({ error: 'Erro temporário ao verificar autenticação com o Firebase.' });
    }
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    // Always return neutral response to prevent account enumeration
    res.json({
      message:
        'Se este e-mail estiver cadastrado, recomendamos entrar diretamente pelo botão "Continuar com Google (Firebase)" para acesso seguro sem senha.',
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.authUser!.id) as Record<string, unknown>;
    res.json({ profile: mapProfile(row) });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const { fullName, weeklyGoalMinutes, currentLevel } = req.body as {
      fullName?: string;
      weeklyGoalMinutes?: number;
      currentLevel?: CEFRLevel;
    };
    const userId = req.authUser!.id;
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    const unlocked: string[] = JSON.parse(String(current.unlocked_levels || '["A1"]'));

    const nextName = fullName && fullName.trim().length >= 2 ? fullName.trim() : String(current.full_name);
    const nextGoal =
      weeklyGoalMinutes && weeklyGoalMinutes >= 30 && weeklyGoalMinutes <= 1200
        ? Math.round(weeklyGoalMinutes)
        : Number(current.weekly_goal_minutes || 150);
    const nextLevel =
      currentLevel && (unlocked.includes(currentLevel) || req.authUser!.role === 'admin')
        ? currentLevel
        : String(current.current_level);

    db.prepare('UPDATE users SET full_name = ?, weekly_goal_minutes = ?, current_level = ? WHERE id = ?').run(
      nextName,
      nextGoal,
      nextLevel,
      userId
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    res.json({ profile: mapProfile(updated) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = (req.body || {}) as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Informe a senha atual e uma nova senha entre 6 e 128 caracteres.' });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: 'A nova senha deve ser diferente da senha atual.' });
      return;
    }
    const row = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.authUser!.id) as
      | { id: string; password_hash: string }
      | undefined;
    if (!row || !verifySecret(currentPassword, row.password_hash)) {
      res.status(401).json({
        error:
          'Senha atual incorreta. Se você criou sua conta diretamente com o Google, acesse pelo botão Google ou entre em contato com o suporte.',
      });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashSecret(newPassword), row.id);
    res.json({ ok: true, message: 'Sua senha foi alterada com sucesso!' });
  });

  function mapCustomLessonRow(r: Record<string, unknown>) {
    let focusVocab: unknown[] = [];
    let materials: unknown[] = [];
    let customObjectives: string[] = [];
    let sectionOrder: string[] = [];
    let hiddenSections: string[] = [];
    let customSpeaking: Record<string, unknown> | null = null;
    let customQuiz: unknown[] = [];
    try {
      focusVocab = JSON.parse(String(r.focus_vocab_json || '[]'));
    } catch {
      focusVocab = [];
    }
    try {
      materials = JSON.parse(String(r.materials_json || '[]'));
    } catch {
      materials = [];
    }
    try {
      customObjectives = JSON.parse(String(r.objectives_json || '[]'));
    } catch {
      customObjectives = [];
    }
    try {
      const parsedOrder = JSON.parse(String(r.section_order_json || '[]'));
      if (Array.isArray(parsedOrder)) sectionOrder = parsedOrder.map(String);
    } catch {
      sectionOrder = [];
    }
    try {
      const parsedHidden = JSON.parse(String(r.hidden_sections_json || '[]'));
      if (Array.isArray(parsedHidden)) hiddenSections = parsedHidden.map(String);
    } catch {
      hiddenSections = [];
    }
    try {
      const parsedSpeaking = JSON.parse(String(r.speaking_json || 'null'));
      if (parsedSpeaking && typeof parsedSpeaking === 'object') {
        customSpeaking = parsedSpeaking as Record<string, unknown>;
      }
    } catch {
      customSpeaking = null;
    }
    try {
      const parsedQuiz = JSON.parse(String(r.exercises_json || '[]'));
      if (Array.isArray(parsedQuiz)) customQuiz = parsedQuiz;
    } catch {
      customQuiz = [];
    }

    let sectionHtml: Record<string, string> = {};
    let ttsAudios: unknown[] = [];
    try {
      const parsedHtml = JSON.parse(String(r.section_html_json || '{}'));
      if (parsedHtml && typeof parsedHtml === 'object' && !Array.isArray(parsedHtml)) {
        sectionHtml = parsedHtml as Record<string, string>;
      }
    } catch {
      sectionHtml = {};
    }
    try {
      const parsedTts = JSON.parse(String(r.tts_audios_json || '[]'));
      if (Array.isArray(parsedTts)) ttsAudios = parsedTts;
    } catch {
      ttsAudios = [];
    }

    return {
      id: r.id,
      courseId: r.course_id,
      category: r.category || 'main_journey',
      levelId: r.level_id,
      moduleId: `${r.level_id}-m${r.module_number || 1}`,
      moduleNumber: Number(r.module_number || 1),
      lessonNumber: Number(r.lesson_number || 61),
      title: r.title,
      cefr: r.cefr,
      theme: r.theme,
      grammarTopic: r.grammar_topic,
      grammarFormula: r.grammar_formula,
      grammarNotePt: r.grammar_note_pt,
      readingHeadline: r.reading_headline,
      readingText: r.reading_text,
      readingPt: r.reading_pt,
      listeningDialogue: r.listening_dialogue,
      writingPromptPt: r.writing_prompt_pt,
      writingModelAnswer: String(r.writing_model_answer || ''),
      focusVocab,
      videoUrl: String(r.video_url || ''),
      youtubeUrl: String(r.youtube_url || ''),
      audioUrl: String(r.audio_url || ''),
      transcription: String(r.transcription || ''),
      htmlContent: String(r.html_content || ''),
      materials,
      customObjectives,
      sectionOrder: sectionOrder.length > 0 ? sectionOrder : undefined,
      hiddenSections: hiddenSections.length > 0 ? hiddenSections : undefined,
      customSpeaking,
      customQuiz: customQuiz.length > 0 ? customQuiz : undefined,
      sectionHtml: Object.keys(sectionHtml).length > 0 ? sectionHtml : undefined,
      ttsAudios: ttsAudios.length > 0 ? ttsAudios : undefined,
      isFreePreview: Boolean(r.is_free_preview),
      isPublished: Boolean(r.is_published),
      updatedAt: r.updated_at,
    };
  }

  // ---------------- PUBLIC CUSTOM LESSONS & CERTIFICATE VERIFIER ----------------
  app.get('/api/custom-lessons', (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM custom_lessons WHERE is_published = 1 ORDER BY lesson_number ASC, updated_at DESC')
      .all() as Record<string, unknown>[];
    const settings = getAdminSettingsObject();
    res.json({
      lessons: rows.map(mapCustomLessonRow),
      moduleOrders: settings.moduleOrders,
    });
  });

  app.get('/api/certificates/verify/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const row = db.prepare('SELECT * FROM certificates WHERE verification_code = ?').get(code) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ valid: false, error: 'Nenhum certificado encontrado com este código de verificação.' });
      return;
    }
    res.json({
      valid: true,
      certificate: {
        id: row.id,
        userId: row.user_id,
        studentName: row.student_name,
        courseName: row.course_name,
        cefrLevel: row.cefr_level,
        workloadHours: Number(row.workload_hours),
        examScore: Number(row.exam_score),
        verificationCode: row.verification_code,
        issuedAt: row.issued_at,
      },
    });
  });

  // ---------------- STUDENT DASHBOARD AGGREGATE ----------------
  app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    const subRow = db.prepare('SELECT * FROM subscriptions WHERE user_id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;

    const lessonRows = db.prepare('SELECT * FROM lesson_progress WHERE user_id = ? ORDER BY updated_at DESC').all(userId) as Record<
      string,
      unknown
    >[];
    const vocabRows = db
      .prepare('SELECT * FROM vocabulary_progress WHERE user_id = ? ORDER BY next_review_at ASC')
      .all(userId) as Record<string, unknown>[];
    const attemptRows = db
      .prepare('SELECT * FROM exam_attempts WHERE user_id = ? ORDER BY completed_at DESC')
      .all(userId) as Record<string, unknown>[];
    const certRows = db.prepare('SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC').all(userId) as Record<
      string,
      unknown
    >[];
    const sessionRows = db
      .prepare('SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 60')
      .all(userId) as Record<string, unknown>[];

    const allAch = db.prepare('SELECT * FROM achievements').all() as Record<string, unknown>[];
    const unlockedAchRows = db
      .prepare('SELECT achievement_id, unlocked_at FROM student_achievements WHERE user_id = ?')
      .all(userId) as { achievement_id: string; unlocked_at: string }[];
    const unlockedMap = new Map(unlockedAchRows.map((a) => [a.achievement_id, a.unlocked_at]));

    const guardianRow = db.prepare('SELECT * FROM guardians WHERE user_id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;
    const childrenRows = guardianRow
      ? (db
          .prepare('SELECT * FROM child_profiles WHERE guardian_id = ? ORDER BY created_at ASC')
          .all(guardianRow.id) as Record<string, unknown>[])
      : [];

    const todayPrefix = new Date().toISOString().slice(0, 10);
    const aiCountRow = db
      .prepare("SELECT COUNT(*) as cnt FROM ai_usage WHERE user_id = ? AND created_at LIKE ?")
      .get(userId, `${todayPrefix}%`) as { cnt: number };

    const adminSettings = getAdminSettingsObject();

    res.json({
      profile: mapProfile(userRow),
      subscription: subRow
        ? {
            id: subRow.id,
            userId,
            planName: subRow.plan_name,
            priceBrl: Number(subRow.price_brl),
            status: subRow.status,
            mpPreapprovalId: subRow.mp_preapproval_id,
            currentPeriodStart: subRow.current_period_start,
            currentPeriodEnd: subRow.current_period_end,
            gracePeriodEndsAt: subRow.grace_period_ends_at,
            cancelledAt: subRow.cancelled_at,
            updatedAt: subRow.updated_at,
          }
        : {
            userId,
            planName: 'FLUENT IMMERSION MEMBERSHIP',
            priceBrl: adminSettings.membershipPriceBrl,
            status: 'none',
          },
      lessonProgress: lessonRows.map((r) => ({
        lessonId: r.lesson_id,
        completedSteps: JSON.parse(String(r.completed_steps || '[]')),
        currentStep: Number(r.current_step || 1),
        quizScore: r.quiz_score !== null ? Number(r.quiz_score) : null,
        completed: Boolean(r.completed),
        completedAt: r.completed_at,
        updatedAt: r.updated_at,
      })),
      vocabProgress: vocabRows.map((r) => ({
        vocabId: r.vocab_id,
        word: r.word,
        translationPt: r.translation_pt,
        cefr: r.cefr,
        status: r.status,
        easeFactor: Number(r.ease_factor),
        intervalDays: Number(r.interval_days),
        repetitions: Number(r.repetitions),
        nextReviewAt: r.next_review_at,
      })),
      examAttempts: attemptRows.map((r) => ({
        id: r.id,
        examId: r.exam_id,
        levelCode: r.level_code,
        examTitle: r.exam_title,
        scorePercent: Number(r.score_percent),
        correctCount: Number(r.correct_count),
        totalQuestions: Number(r.total_questions),
        passed: Boolean(r.passed),
        weakTopics: JSON.parse(String(r.weak_topics || '[]')),
        skillBreakdown: JSON.parse(String(r.skill_breakdown || '{}')),
        completedAt: r.completed_at,
      })),
      certificates: certRows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        studentName: r.student_name,
        courseName: r.course_name,
        cefrLevel: r.cefr_level,
        workloadHours: Number(r.workload_hours),
        examScore: Number(r.exam_score),
        verificationCode: r.verification_code,
        issuedAt: r.issued_at,
      })),
      studySessions: sessionRows.map((r) => ({
        id: r.id,
        activityType: r.activity_type,
        referenceId: r.reference_id,
        durationMinutes: Number(r.duration_minutes),
        xpEarned: Number(r.xp_earned),
        createdAt: r.created_at,
      })),
      achievements: allAch.map((a) => ({
        id: a.id,
        code: a.code,
        title: a.title,
        description: a.description,
        xpReward: Number(a.xp_reward),
        unlocked: unlockedMap.has(String(a.id)),
        unlockedAt: unlockedMap.get(String(a.id)) || null,
      })),
      guardian: {
        configured: Boolean(guardianRow),
        lgpdConsentAccepted: Boolean(guardianRow?.lgpd_consent_accepted),
        lgpdConsentAt: guardianRow?.lgpd_consent_at || null,
        children: childrenRows.map((c) => ({
          id: c.id,
          displayName: c.display_name,
          avatarTheme: c.avatar_theme,
          ageGroup: c.age_group,
          starsEarned: Number(c.stars_earned),
          lessonsCompleted: Number(c.lessons_completed),
          dailyLimitMinutes: Number(c.daily_limit_minutes),
          createdAt: c.created_at,
        })),
      },
      aiUsageToday: Number(aiCountRow?.cnt || 0),
      aiDailyLimit: adminSettings.aiDailyLimit,
      adminSettings,
      gamification: buildGamificationSummary(userId, userRow),
    });
  });

  // ---------------- DAILY CHECK-IN (XP & STREAK CONSISTENCY) ----------------
  app.post('/api/progress/daily-checkin', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const today = new Date().toISOString().slice(0, 10);
    const already = db
      .prepare(
        "SELECT id FROM study_sessions WHERE user_id = ? AND activity_type = 'daily_checkin' AND created_at LIKE ?"
      )
      .get(userId, `${today}%`);

    if (already) {
      const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
      res.json({
        ok: true,
        alreadyCheckedIn: true,
        xpAwarded: 0,
        gamification: buildGamificationSummary(userId, freshUser),
      });
      return;
    }

    const now = new Date().toISOString();
    const xpAwarded = 25;
    db.prepare('UPDATE users SET xp_points = xp_points + ? WHERE id = ?').run(xpAwarded, userId);
    db.prepare(
      'INSERT INTO study_sessions (id, user_id, activity_type, reference_id, duration_minutes, xp_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(crypto.randomUUID(), userId, 'daily_checkin', `checkin-${today}`, 5, xpAwarded, now);

    updateStreak(userId);
    const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    res.json({
      ok: true,
      alreadyCheckedIn: false,
      xpAwarded,
      gamification: buildGamificationSummary(userId, freshUser),
    });
  });

  // ---------------- PROGRESS & SPACED REPETITION ----------------
  app.post('/api/progress/lesson', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { lessonId, completedSteps, currentStep, quizScore, completed, durationMinutes } = req.body as {
      lessonId: string;
      completedSteps: number[];
      currentStep: number;
      quizScore?: number | null;
      completed?: boolean;
      durationMinutes?: number;
    };
    if (!lessonId) {
      res.status(400).json({ error: 'lessonId é obrigatório.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = db
      .prepare('SELECT id, completed, completed_steps FROM lesson_progress WHERE user_id = ? AND lesson_id = ?')
      .get(userId, lessonId) as { id: string; completed: number; completed_steps: string } | undefined;

    const mergedSteps = Array.from(
      new Set([
        ...(existing ? (JSON.parse(existing.completed_steps) as number[]) : []),
        ...(Array.isArray(completedSteps) ? completedSteps : []),
      ])
    ).sort((a, b) => a - b);

    const isNowCompleted = Boolean(completed) || Boolean(existing?.completed) || mergedSteps.length >= 15;
    const newlyCompleted = isNowCompleted && !existing?.completed;

    if (existing) {
      db.prepare(
        `UPDATE lesson_progress
         SET completed_steps = ?, current_step = ?, quiz_score = COALESCE(?, quiz_score),
             completed = ?, completed_at = COALESCE(completed_at, ?), updated_at = ?
         WHERE id = ?`
      ).run(
        JSON.stringify(mergedSteps),
        currentStep || 1,
        quizScore ?? null,
        isNowCompleted ? 1 : 0,
        isNowCompleted ? now : null,
        now,
        existing.id
      );
    } else {
      db.prepare(
        `INSERT INTO lesson_progress (id, user_id, lesson_id, completed_steps, current_step, quiz_score, completed, completed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        userId,
        lessonId,
        JSON.stringify(mergedSteps),
        currentStep || 1,
        quizScore ?? null,
        isNowCompleted ? 1 : 0,
        isNowCompleted ? now : null,
        now
      );
    }

    const xpEarned = newlyCompleted ? 80 : 15;
    db.prepare('UPDATE users SET xp_points = xp_points + ? WHERE id = ?').run(xpEarned, userId);
    db.prepare(
      'INSERT INTO study_sessions (id, user_id, activity_type, reference_id, duration_minutes, xp_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      crypto.randomUUID(),
      userId,
      newlyCompleted ? 'lesson_completed' : 'lesson_step',
      lessonId,
      Math.max(2, Math.min(60, Number(durationMinutes || (newlyCompleted ? 20 : 5)))),
      xpEarned,
      now
    );

    updateStreak(userId);

    const completedCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM lesson_progress WHERE user_id = ? AND completed = 1').get(userId) as {
        cnt: number;
      }
    ).cnt;
    if (completedCount >= 1) awardAchievement(userId, 'FIRST_LESSON');
    if (completedCount >= 5) awardAchievement(userId, 'FIVE_LESSONS');

    res.json({ ok: true, newlyCompleted, xpEarned, completedSteps: mergedSteps });
  });

  app.post('/api/progress/vocabulary', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { vocabId, word, translationPt, cefr, quality } = req.body as {
      vocabId: string;
      word: string;
      translationPt?: string;
      cefr?: string;
      quality: number;
    };
    if (!vocabId || !word) {
      res.status(400).json({ error: 'vocabId e word são obrigatórios.' });
      return;
    }

    const existing = db
      .prepare('SELECT * FROM vocabulary_progress WHERE user_id = ? AND vocab_id = ?')
      .get(userId, vocabId) as Record<string, unknown> | undefined;

    const next = calculateNextSM2(
      existing ? Number(existing.ease_factor) : 2.5,
      existing ? Number(existing.interval_days) : 1,
      existing ? Number(existing.repetitions) : 0,
      Number(quality ?? 4)
    );
    const now = new Date().toISOString();

    if (existing) {
      db.prepare(
        `UPDATE vocabulary_progress
         SET status = ?, ease_factor = ?, interval_days = ?, repetitions = ?, next_review_at = ?, updated_at = ?
         WHERE id = ?`
      ).run(next.status, next.easeFactor, next.intervalDays, next.repetitions, next.nextReviewAt, now, existing.id);
    } else {
      db.prepare(
        `INSERT INTO vocabulary_progress (id, user_id, vocab_id, word, translation_pt, cefr, status, ease_factor, interval_days, repetitions, next_review_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        userId,
        vocabId,
        word,
        translationPt || '',
        cefr || 'A1',
        next.status,
        next.easeFactor,
        next.intervalDays,
        next.repetitions,
        next.nextReviewAt,
        now
      );
    }

    db.prepare('UPDATE users SET xp_points = xp_points + 10 WHERE id = ?').run(userId);
    updateStreak(userId);

    const vocabCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM vocabulary_progress WHERE user_id = ?').get(userId) as { cnt: number }
    ).cnt;
    if (vocabCount >= 10) awardAchievement(userId, 'VOCAB_10');

    res.json({ ok: true, srs: next });
  });

  // ---------------- PLACEMENT TEST & 40-QUESTION LEVEL EXAMS ----------------
  app.post('/api/assessments/placement', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { answers, preferStartAtA1 } = req.body as {
      answers: Record<string, string>;
      preferStartAtA1?: boolean;
    };

    let correctCount = 0;
    const skillBreakdown: Record<string, { correct: number; total: number }> = {};
    const weakTopicsSet = new Set<string>();

    for (const q of PLACEMENT_TEST.questions) {
      if (!skillBreakdown[q.skill]) skillBreakdown[q.skill] = { correct: 0, total: 0 };
      skillBreakdown[q.skill].total += 1;
      const isCorrect = gradeQuestionAnswer(q, answers?.[q.id]);
      if (isCorrect) {
        correctCount += 1;
        skillBreakdown[q.skill].correct += 1;
      } else {
        weakTopicsSet.add(q.topicTag);
      }
    }

    const total = PLACEMENT_TEST.questions.length;
    const scorePercent = Math.round((correctCount / total) * 100);
    const recommendedLevel = recommendLevelFromPlacement(correctCount);
    const settings = getAdminSettingsObject();

    const order: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const userRow = db.prepare('SELECT unlocked_levels FROM users WHERE id = ?').get(userId) as { unlocked_levels: string };
    const currentUnlocked = new Set<CEFRLevel>(JSON.parse(userRow.unlocked_levels || '["A1"]'));

    if (settings.placementUnlocksLevel && !preferStartAtA1) {
      const idx = order.indexOf(recommendedLevel);
      for (let i = 0; i <= idx; i++) currentUnlocked.add(order[i]);
    }

    const targetStartLevel: CEFRLevel = preferStartAtA1
      ? 'A1'
      : settings.placementUnlocksLevel
        ? recommendedLevel
        : 'A1';

    db.prepare(
      'UPDATE users SET placement_level = ?, placement_score = ?, current_level = ?, unlocked_levels = ?, xp_points = xp_points + 60 WHERE id = ?'
    ).run(recommendedLevel, scorePercent, targetStartLevel, JSON.stringify(Array.from(currentUnlocked)), userId);

    const attemptId = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO exam_attempts (id, user_id, exam_id, level_code, exam_title, score_percent, correct_count, total_questions, passed, weak_topics, skill_breakdown, completed_at)
       VALUES (?, ?, ?, 'PLACEMENT', ?, ?, ?, ?, 1, ?, ?, ?)`
    ).run(
      attemptId,
      userId,
      PLACEMENT_TEST.id,
      PLACEMENT_TEST.title,
      scorePercent,
      correctCount,
      total,
      JSON.stringify(Array.from(weakTopicsSet).slice(0, 6)),
      JSON.stringify(skillBreakdown),
      now
    );

    db.prepare(
      'INSERT INTO study_sessions (id, user_id, activity_type, reference_id, duration_minutes, xp_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(crypto.randomUUID(), userId, 'placement_test', PLACEMENT_TEST.id, 15, 60, now);

    awardAchievement(userId, 'PLACEMENT_DONE');
    updateStreak(userId);

    res.json({
      attemptId,
      recommendedLevel,
      appliedStartLevel: targetStartLevel,
      placementUnlocksLevel: settings.placementUnlocksLevel,
      scorePercent,
      correctCount,
      totalQuestions: total,
      skillBreakdown,
      weakTopics: Array.from(weakTopicsSet).slice(0, 6),
    });
  });

  app.post('/api/assessments/exam', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { levelCode, answers } = req.body as { levelCode: CEFRLevel; answers: Record<string, string> };
    const validLevels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    if (!validLevels.includes(levelCode)) {
      res.status(400).json({ error: 'Nível CEFR inválido.' });
      return;
    }

    const settings = getAdminSettingsObject();
    const exam = getLevelFinalExam(levelCode, settings.minExamPassScore);

    let correctCount = 0;
    const skillBreakdown: Record<string, { correct: number; total: number }> = {};
    const weakTopicsSet = new Set<string>();
    const gradedItems: { questionId: string; answer: string; isCorrect: boolean }[] = [];

    for (const q of exam.questions) {
      if (!skillBreakdown[q.skill]) skillBreakdown[q.skill] = { correct: 0, total: 0 };
      skillBreakdown[q.skill].total += 1;
      const studentAns = answers?.[q.id] || '';
      const isCorrect = gradeQuestionAnswer(q, studentAns);
      gradedItems.push({ questionId: q.id, answer: studentAns, isCorrect });
      if (isCorrect) {
        correctCount += 1;
        skillBreakdown[q.skill].correct += 1;
      } else {
        weakTopicsSet.add(q.topicTag);
      }
    }

    const total = exam.questions.length; // 40 questions
    const scorePercent = Math.round((correctCount / total) * 100);
    const passed = scorePercent >= settings.minExamPassScore;
    const now = new Date().toISOString();
    const attemptId = crypto.randomUUID();

    db.prepare(
      `INSERT INTO exam_attempts (id, user_id, exam_id, level_code, exam_title, score_percent, correct_count, total_questions, passed, weak_topics, skill_breakdown, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      attemptId,
      userId,
      exam.id,
      levelCode,
      exam.title,
      scorePercent,
      correctCount,
      total,
      passed ? 1 : 0,
      JSON.stringify(Array.from(weakTopicsSet).slice(0, 8)),
      JSON.stringify(skillBreakdown),
      now
    );

    const insertAns = db.prepare(
      'INSERT INTO exam_answers (id, attempt_id, question_id, student_answer, is_correct) VALUES (?, ?, ?, ?, ?)'
    );
    for (const item of gradedItems) {
      insertAns.run(crypto.randomUUID(), attemptId, item.questionId, item.answer.slice(0, 500), item.isCorrect ? 1 : 0);
    }

    let issuedCertificate: Record<string, unknown> | null = null;
    let nextUnlockedLevel: CEFRLevel | null = null;

    if (passed) {
      const userRow = db.prepare('SELECT full_name, unlocked_levels FROM users WHERE id = ?').get(userId) as {
        full_name: string;
        unlocked_levels: string;
      };
      const unlocked = new Set<CEFRLevel>(JSON.parse(userRow.unlocked_levels || '["A1"]'));
      unlocked.add(levelCode);
      const nextIdx = validLevels.indexOf(levelCode) + 1;
      if (nextIdx < validLevels.length) {
        nextUnlockedLevel = validLevels[nextIdx];
        unlocked.add(nextUnlockedLevel);
      }

      db.prepare('UPDATE users SET unlocked_levels = ?, current_level = ?, xp_points = xp_points + 250 WHERE id = ?').run(
        JSON.stringify(Array.from(unlocked)),
        nextUnlockedLevel || levelCode,
        userId
      );

      // Issue digital certificate if not already issued for this level (or update if higher score)
      const existingCert = db
        .prepare('SELECT * FROM certificates WHERE user_id = ? AND cefr_level = ?')
        .get(userId, levelCode) as Record<string, unknown> | undefined;

      if (!existingCert) {
        const code = `FI-${levelCode}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const certId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO certificates (id, user_id, student_name, course_name, cefr_level, workload_hours, exam_score, verification_code, issued_at)
           VALUES (?, ?, ?, ?, ?, 60, ?, ?, ?)`
        ).run(certId, userId, userRow.full_name, `English Master Journey — Nível ${levelCode}`, levelCode, scorePercent, code, now);
        issuedCertificate = {
          id: certId,
          studentName: userRow.full_name,
          courseName: `English Master Journey — Nível ${levelCode}`,
          cefrLevel: levelCode,
          workloadHours: 60,
          examScore: scorePercent,
          verificationCode: code,
          issuedAt: now,
        };
      } else {
        if (scorePercent > Number(existingCert.exam_score)) {
          db.prepare('UPDATE certificates SET exam_score = ? WHERE id = ?').run(scorePercent, existingCert.id);
        }
        issuedCertificate = {
          id: existingCert.id,
          studentName: existingCert.student_name,
          courseName: existingCert.course_name,
          cefrLevel: existingCert.cefr_level,
          workloadHours: Number(existingCert.workload_hours),
          examScore: Math.max(scorePercent, Number(existingCert.exam_score)),
          verificationCode: existingCert.verification_code,
          issuedAt: existingCert.issued_at,
        };
      }

      awardAchievement(userId, 'LEVEL_MASTER');
      awardAchievement(userId, 'CERTIFIED');
    } else {
      db.prepare('UPDATE users SET xp_points = xp_points + 40 WHERE id = ?').run(userId);
    }

    db.prepare(
      'INSERT INTO study_sessions (id, user_id, activity_type, reference_id, duration_minutes, xp_earned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(crypto.randomUUID(), userId, 'level_exam', exam.id, 35, passed ? 250 : 40, now);
    updateStreak(userId);

    res.json({
      attemptId,
      examTitle: exam.title,
      levelCode,
      scorePercent,
      passingScore: settings.minExamPassScore,
      correctCount,
      totalQuestions: total,
      passed,
      nextUnlockedLevel,
      weakTopics: Array.from(weakTopicsSet).slice(0, 8),
      skillBreakdown,
      certificate: issuedCertificate,
    });
  });

  // ---------------- GUARDIAN & KIDS ENGLISH (LGPD COMPLIANT) ----------------
  app.post('/api/guardian/setup', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { pin, lgpdConsentAccepted } = req.body as { pin?: string; lgpdConsentAccepted?: boolean };
    if (!lgpdConsentAccepted) {
      res.status(400).json({ error: 'O consentimento parental LGPD é obrigatório para criar perfis infantis.' });
      return;
    }
    if (!pin || !/^\d{4}$/.test(pin)) {
      res.status(400).json({ error: 'Defina um PIN parental numérico de 4 dígitos.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = db.prepare('SELECT id FROM guardians WHERE user_id = ?').get(userId) as { id: string } | undefined;
    if (existing) {
      db.prepare(
        'UPDATE guardians SET pin_hash = ?, lgpd_consent_accepted = 1, lgpd_consent_at = ? WHERE id = ?'
      ).run(hashSecret(pin), now, existing.id);
    } else {
      db.prepare(
        'INSERT INTO guardians (id, user_id, pin_hash, lgpd_consent_accepted, lgpd_consent_at, created_at) VALUES (?, ?, ?, 1, ?, ?)'
      ).run(crypto.randomUUID(), userId, hashSecret(pin), now, now);
    }

    awardAchievement(userId, 'KIDS_GUARDIAN');
    res.json({ ok: true });
  });

  app.post('/api/guardian/verify-pin', requireAuth, (req: AuthedRequest, res) => {
    const { pin } = req.body as { pin?: string };
    const guardian = db.prepare('SELECT pin_hash FROM guardians WHERE user_id = ?').get(req.authUser!.id) as
      | { pin_hash: string }
      | undefined;
    if (!guardian || !verifySecret(pin || '', guardian.pin_hash)) {
      res.status(403).json({ error: 'PIN parental incorreto.' });
      return;
    }
    res.json({ valid: true });
  });

  app.post('/api/guardian/children', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const { displayName, avatarTheme, ageGroup, dailyLimitMinutes } = req.body as {
      displayName?: string;
      avatarTheme?: string;
      ageGroup?: '4-5' | '6-8' | '9-11';
      dailyLimitMinutes?: number;
    };
    const guardian = db.prepare('SELECT id, lgpd_consent_accepted FROM guardians WHERE user_id = ?').get(userId) as
      | { id: string; lgpd_consent_accepted: number }
      | undefined;
    if (!guardian || !guardian.lgpd_consent_accepted) {
      res.status(400).json({ error: 'Configure o consentimento LGPD do responsável antes de cadastrar crianças.' });
      return;
    }
    if (!displayName || displayName.trim().length < 2) {
      res.status(400).json({ error: 'Informe um primeiro nome ou apelido para o perfil infantil.' });
      return;
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO child_profiles (id, guardian_id, display_name, avatar_theme, age_group, stars_earned, lessons_completed, daily_limit_minutes, created_at)
       VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)`
    ).run(
      id,
      guardian.id,
      displayName.trim(),
      avatarTheme || 'astronaut',
      ageGroup || '6-8',
      Math.max(10, Math.min(120, Number(dailyLimitMinutes || 30))),
      now
    );

    res.status(201).json({ id, displayName: displayName.trim() });
  });

  app.post('/api/guardian/children/:id/reward', requireAuth, (req: AuthedRequest, res) => {
    const childId = req.params.id;
    const { stars = 5, completedLesson = true } = req.body as { stars?: number; completedLesson?: boolean };
    const guardian = db.prepare('SELECT id FROM guardians WHERE user_id = ?').get(req.authUser!.id) as
      | { id: string }
      | undefined;
    if (!guardian) {
      res.status(403).json({ error: 'Perfil de responsável não configurado.' });
      return;
    }
    const child = db
      .prepare('SELECT id FROM child_profiles WHERE id = ? AND guardian_id = ?')
      .get(childId, guardian.id);
    if (!child) {
      res.status(404).json({ error: 'Perfil infantil não encontrado para este responsável.' });
      return;
    }
    db.prepare(
      'UPDATE child_profiles SET stars_earned = stars_earned + ?, lessons_completed = lessons_completed + ? WHERE id = ?'
    ).run(Number(stars), completedLesson ? 1 : 0, childId);
    res.json({ ok: true });
  });

  app.delete('/api/guardian/children/:id', requireAuth, (req: AuthedRequest, res) => {
    const guardian = db.prepare('SELECT id FROM guardians WHERE user_id = ?').get(req.authUser!.id) as
      | { id: string }
      | undefined;
    if (!guardian) {
      res.status(403).json({ error: 'Acesso negado.' });
      return;
    }
    db.prepare('DELETE FROM child_profiles WHERE id = ? AND guardian_id = ?').run(req.params.id, guardian.id);
    res.json({ ok: true });
  });

  // ---------------- BASIC AI ENGLISH ASSISTANT (SERVER-SIDE GEMINI ONLY) ----------------
  async function runGeminiAssistant(userId: string, feature: string, systemPrompt: string, userMessage: string) {
    const settings = getAdminSettingsObject();
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const usageCount = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM ai_usage WHERE user_id = ? AND created_at LIKE ?")
        .get(userId, `${todayPrefix}%`) as { cnt: number }
    ).cnt;

    if (usageCount >= settings.aiDailyLimit) {
      throw new Error(
        `Você atingiu o limite diário de ${settings.aiDailyLimit} consultas ao Assistente de IA. Seu limite renova amanhã.`
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
      throw new Error(
        'O Assistente de IA requer a variável GEMINI_API_KEY configurada no servidor. Configure-a nos segredos do ambiente para ativar respostas geradas por IA.'
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userMessage,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    const reply = response.text || 'Não foi possível gerar uma resposta agora. Tente reformular sua pergunta.';
    db.prepare(
      'INSERT INTO ai_usage (id, user_id, feature, prompt_excerpt, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(crypto.randomUUID(), userId, feature, userMessage.slice(0, 160), new Date().toISOString());

    awardAchievement(userId, 'AI_CURIOSITY');
    return { reply, usageToday: usageCount + 1, dailyLimit: settings.aiDailyLimit };
  }

  app.post('/api/ai/assist', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { mode, message, cefrLevel } = req.body as {
        mode?: string;
        message?: string;
        cefrLevel?: string;
      };
      if (!message || message.trim().length < 2) {
        res.status(400).json({ error: 'Digite sua dúvida ou frase para o assistente.' });
        return;
      }

      const level = cefrLevel || req.authUser!.current_level || 'A1';
      const systemPrompt = `Você é o Assistente Pedagógico de Inglês da plataforma FLUENT IMMERSION.
Regras obrigatórias:
- Explique sempre em Português Brasileiro claro, didático, acolhedor e objetivo.
- Forneça exemplos práticos em Inglês calibrados exatamente para o nível CEFR ${level} do estudante.
- Quando houver erro do estudante, explique o porquê com delicadeza e apresente a forma natural corrigida.
- Modo selecionado pelo estudante: ${mode || 'general'}.
- Nunca mencione nomes de modelos de IA, sistemas internos ou provedores externos.
- Organize sua resposta com títulos curtos ou tópicos claros.`;

      const result = await runGeminiAssistant(req.authUser!.id, mode || 'chat', systemPrompt, message.trim());
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao consultar o assistente.' });
    }
  });

  app.post('/api/ai/correct-writing', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { text, promptEn, cefrLevel } = req.body as {
        text?: string;
        promptEn?: string;
        cefrLevel?: string;
      };
      if (!text || text.trim().length < 8) {
        res.status(400).json({ error: 'Escreva ao menos uma frase em inglês para receber correção.' });
        return;
      }
      const level = cefrLevel || req.authUser!.current_level || 'A1';
      const systemPrompt = `Você é um corretor de redação da escola FLUENT IMMERSION para estudantes brasileiros no nível CEFR ${level}.
Avalie o texto em inglês do aluno considerando:
1. Pontos fortes do texto.
2. Correções gramaticais e lexicais específicas (mostre: original -> versão natural).
3. Versão reescrita aprimorada mantendo o nível ${level}.
4. Próxima dica prática de estudo.
Responda em Português Brasileiro com os exemplos e reescrita em Inglês.`;

      const prompt = `Proposta da aula: ${promptEn || 'Escrita livre em inglês'}\n\nTexto do estudante:\n${text.trim()}`;
      const result = await runGeminiAssistant(req.authUser!.id, 'writing_correction', systemPrompt, prompt);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao corrigir escrita.' });
    }
  });

  // ---------------- MERCADO PAGO MONTHLY SUBSCRIPTIONS (R$ 29,90/MÊS) ----------------
  function getMercadoPagoConfig() {
    const token = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
    const webhookSecret = (process.env.MERCADOPAGO_WEBHOOK_SECRET || '').trim();
    const envPlanId = (process.env.MERCADOPAGO_PLAN_ID || '').trim();
    const mpEnv = (process.env.MERCADOPAGO_ENV || 'production').trim().toLowerCase() === 'sandbox' ? 'sandbox' : 'production';

    const storedPlanRow = db
      .prepare("SELECT value_json FROM admin_settings WHERE key = 'mp_preapproval_plan_id'")
      .get() as { value_json: string } | undefined;
    let storedPlanId = '';
    if (storedPlanRow) {
      try {
        storedPlanId = String(JSON.parse(storedPlanRow.value_json) || '');
      } catch {
        storedPlanId = '';
      }
    }

    const tokenReady = Boolean(token && token !== 'YOUR_MERCADOPAGO_ACCESS_TOKEN');
    const webhookReady = Boolean(webhookSecret && webhookSecret !== 'YOUR_MERCADOPAGO_WEBHOOK_SECRET');
    const planId =
      envPlanId && envPlanId !== 'YOUR_PREAPPROVAL_PLAN_ID'
        ? envPlanId
        : storedPlanId;

    return {
      token,
      webhookSecret,
      planId,
      env: mpEnv,
      tokenReady,
      webhookReady,
      publicBaseUrl: APP_URL,
      webhookUrl: `${APP_URL}/api/webhooks/mercadopago`,
      backUrl: `${APP_URL}/payment/success`,
    };
  }

  function isSafeMercadoPagoId(id: string): boolean {
    return /^[a-zA-Z0-9_-]{1,64}$/.test(id);
  }

  function verifyMercadoPagoHmac(req: Request, webhookSecret: string): boolean {
    const signatureHeader = String(req.headers['x-signature'] || '');
    const requestId = String(req.headers['x-request-id'] || '');
    const dataId = String(
      (req.query['data.id'] as string) ||
        (req.query.id as string) ||
        req.body?.data?.id ||
        ''
    );

    const tsMatch = signatureHeader.match(/ts=([^,\s]+)/);
    const v1Match = signatureHeader.match(/v1=([a-fA-F0-9]+)/);
    if (!tsMatch || !v1Match) return false;

    const parts: string[] = [];
    if (dataId) parts.push(`id:${dataId.toLowerCase()};`);
    if (requestId) parts.push(`request-id:${requestId};`);
    parts.push(`ts:${tsMatch[1]};`);
    const manifest = parts.join('');

    const computedHex = crypto.createHmac('sha256', webhookSecret).update(manifest).digest('hex');
    const expectedBuf = Buffer.from(computedHex, 'hex');
    const receivedBuf = Buffer.from(v1Match[1].toLowerCase(), 'hex');
    if (expectedBuf.length !== receivedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, receivedBuf);
  }

  function mapMercadoPagoStatusToSub(mpStatus: string): 'active' | 'cancelled' | 'paused' | 'past_due' | 'pending' {
    const normalized = mpStatus.toLowerCase();
    if (normalized === 'authorized' || normalized === 'approved' || normalized === 'processed') return 'active';
    if (normalized === 'cancelled') return 'cancelled';
    if (normalized === 'paused') return 'paused';
    if (normalized === 'rejected' || normalized === 'recycling') return 'past_due';
    return 'pending';
  }

  function applyMercadoPagoUpdate(params: {
    userId: string;
    preapprovalId?: string | null;
    resourceId: string;
    eventId?: string | null;
    mpStatus: string;
    amountBrl: number;
    nextPaymentDate?: string | null;
    rawPayload: Record<string, unknown>;
  }) {
    const now = new Date();
    const nowIso = now.toISOString();
    const settings = getAdminSettingsObject();
    const mappedSubStatus = mapMercadoPagoStatusToSub(params.mpStatus);
    const computedPeriodEnd =
      params.nextPaymentDate || new Date(now.getTime() + 30 * 86400000).toISOString();
    const graceEnd = new Date(now.getTime() + settings.subscriptionGraceDays * 86400000).toISOString();

    db.prepare(
      `INSERT INTO subscriptions (id, user_id, mp_preapproval_id, plan_name, price_brl, status, current_period_start, current_period_end, grace_period_ends_at, updated_at)
       VALUES (?, ?, ?, 'FLUENT IMMERSION MEMBERSHIP', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         mp_preapproval_id = COALESCE(excluded.mp_preapproval_id, subscriptions.mp_preapproval_id),
         status = excluded.status,
         current_period_start = CASE WHEN excluded.status = 'active' THEN excluded.current_period_start ELSE subscriptions.current_period_start END,
         current_period_end = CASE WHEN excluded.status = 'active' THEN excluded.current_period_end ELSE subscriptions.current_period_end END,
         grace_period_ends_at = CASE WHEN excluded.status = 'past_due' THEN excluded.grace_period_ends_at ELSE subscriptions.grace_period_ends_at END,
         cancelled_at = CASE WHEN excluded.status = 'cancelled' THEN excluded.updated_at ELSE subscriptions.cancelled_at END,
         updated_at = excluded.updated_at`
    ).run(
      crypto.randomUUID(),
      params.userId,
      params.preapprovalId || null,
      params.amountBrl || settings.membershipPriceBrl,
      mappedSubStatus,
      mappedSubStatus === 'active' ? nowIso : null,
      mappedSubStatus === 'active' ? computedPeriodEnd : null,
      mappedSubStatus === 'past_due' ? graceEnd : null,
      nowIso
    );

    const txStatus =
      mappedSubStatus === 'active'
        ? 'approved'
        : mappedSubStatus === 'past_due'
          ? 'rejected'
          : mappedSubStatus === 'cancelled'
            ? 'cancelled'
            : 'pending';

    db.prepare(
      `INSERT OR IGNORE INTO payment_transactions (id, user_id, mp_payment_id, mp_event_id, amount_brl, status, raw_payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      params.userId,
      params.resourceId,
      params.eventId || `sync-${params.resourceId}-${txStatus}`,
      params.amountBrl || settings.membershipPriceBrl,
      txStatus,
      JSON.stringify(params.rawPayload),
      nowIso
    );

    return { status: mappedSubStatus, currentPeriodEnd: mappedSubStatus === 'active' ? computedPeriodEnd : null };
  }

  app.get('/api/subscriptions/config-status', requireAuth, (_req, res) => {
    const cfg = getMercadoPagoConfig();
    const settings = getAdminSettingsObject();
    res.json({
      configured: cfg.tokenReady,
      webhookConfigured: cfg.webhookReady,
      planLinked: Boolean(cfg.planId),
      env: cfg.env,
      priceBrl: settings.membershipPriceBrl,
      billingCycle: 'monthly',
      acceptedMethods: ['PIX', 'Boleto Bancário', 'Cartão de Crédito', 'Cartão de Débito', 'Saldo Mercado Pago'],
    });
  });

  app.post('/api/subscriptions/checkout', requireAuth, async (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const settings = getAdminSettingsObject();
    const cfg = getMercadoPagoConfig();

    if (!cfg.tokenReady) {
      res.status(503).json({
        configured: false,
        error:
          'O checkout do Mercado Pago aguarda o token MERCADOPAGO_ACCESS_TOKEN nos Segredos do servidor (Settings → Secrets). Por segurança, a plataforma nunca aprova assinaturas simuladas.',
      });
      return;
    }

    const body = (req.body || {}) as { payerEmail?: string; paymentMode?: 'checkout_pro' | 'recurring' };
    const paymentMode: 'checkout_pro' | 'recurring' =
      body.paymentMode === 'recurring' ? 'recurring' : 'checkout_pro';
    const candidateEmail =
      typeof body.payerEmail === 'string' && body.payerEmail.trim()
        ? body.payerEmail.trim().toLowerCase()
        : req.authUser!.email;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail)) {
      res.status(400).json({ error: 'Informe um e-mail de pagador válido para o Mercado Pago.' });
      return;
    }

    try {
      const unitPrice = Number(settings.membershipPriceBrl.toFixed(2));
      const isHttpsPublic = cfg.publicBaseUrl.startsWith('https://');

      if (paymentMode === 'checkout_pro') {
        // Mercado Pago Checkout Pro authorizes PIX, Boleto, Credit Card, Debit Card, and Mercado Pago Balance
        const prefPayload: Record<string, unknown> = {
          items: [
            {
              id: 'fluent-immersion-30d',
              title: 'Fluent Immersion - Acesso 30 dias (A1-C2)',
              description: 'Todos os níveis A1 ao C2, Business, Biblical, Kids e Certificados PDF',
              quantity: 1,
              currency_id: 'BRL',
              unit_price: unitPrice,
            },
          ],
          payer: {
            email: candidateEmail,
          },
          external_reference: userId,
          statement_descriptor: 'FLUENT IMMERSION',
          payment_methods: {
            excluded_payment_methods: [],
            excluded_payment_types: [],
            installments: 12,
          },
          back_urls: {
            success: `${cfg.publicBaseUrl}/payment/success`,
            pending: `${cfg.publicBaseUrl}/payment/pending`,
            failure: `${cfg.publicBaseUrl}/subscription?checkoutError=${encodeURIComponent(
              'Pagamento não concluído. Você pode tentar novamente com PIX, Boleto ou Cartão.'
            )}`,
          },
        };
        if (isHttpsPublic) {
          prefPayload.auto_return = 'approved';
          prefPayload.notification_url = cfg.webhookUrl;
        }

        const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(prefPayload),
        });

        const mpData = (await mpRes.json()) as {
          id?: string;
          init_point?: string;
          sandbox_init_point?: string;
          message?: string;
          cause?: { description?: string }[];
        };

        const checkoutUrl =
          cfg.env === 'sandbox' ? mpData.sandbox_init_point || mpData.init_point : mpData.init_point;

        if (!mpRes.ok || !checkoutUrl || !mpData.id) {
          const detail = mpData.cause?.[0]?.description || mpData.message;
          res.status(502).json({
            error:
              detail ||
              'Não foi possível gerar o Checkout Pro (PIX/Boleto/Cartão) no Mercado Pago. Verifique seu Access Token.',
          });
          return;
        }

        const now = new Date().toISOString();
        db.prepare(
          `INSERT INTO subscriptions (id, user_id, mp_preapproval_id, plan_name, price_brl, status, updated_at)
           VALUES (?, ?, ?, 'FLUENT IMMERSION MEMBERSHIP', ?, 'pending', ?)
           ON CONFLICT(user_id) DO UPDATE SET mp_preapproval_id = excluded.mp_preapproval_id, status = 'pending', updated_at = excluded.updated_at`
        ).run(crypto.randomUUID(), userId, `pref:${mpData.id}`, settings.membershipPriceBrl, now);

        res.json({
          configured: true,
          env: cfg.env,
          paymentMode: 'checkout_pro',
          checkoutUrl,
          preferenceId: mpData.id,
          preapprovalId: `pref:${mpData.id}`,
          status: 'pending',
        });
        return;
      }

      // Optional recurring credit card subscription (/preapproval)
      const mpPayload: Record<string, unknown> = {
        reason: 'Fluent Immersion - Plano Mensal (A1-C2)',
        external_reference: userId,
        payer_email: candidateEmail,
        auto_recurring: {
          frequency: 1,
          frequency_type: 'months',
          transaction_amount: unitPrice,
          currency_id: 'BRL',
        },
        back_url: cfg.backUrl,
        status: 'pending',
      };

      const mpRes = await fetch('https://api.mercadopago.com/preapproval', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mpPayload),
      });

      const mpData = (await mpRes.json()) as {
        id?: string;
        init_point?: string;
        sandbox_init_point?: string;
        message?: string;
        cause?: { description?: string }[];
      };

      const checkoutUrl = cfg.env === 'sandbox' ? mpData.sandbox_init_point || mpData.init_point : mpData.init_point;

      if (!mpRes.ok || !checkoutUrl || !mpData.id) {
        const detail = mpData.cause?.[0]?.description || mpData.message;
        res.status(502).json({
          error: detail || 'Não foi possível criar a assinatura mensal no Mercado Pago. Verifique se o Access Token e o e-mail de pagador correspondem ao ambiente (Produção ou Sandbox).',
        });
        return;
      }

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO subscriptions (id, user_id, mp_preapproval_id, plan_name, price_brl, status, updated_at)
         VALUES (?, ?, ?, 'FLUENT IMMERSION MEMBERSHIP', ?, 'pending', ?)
         ON CONFLICT(user_id) DO UPDATE SET mp_preapproval_id = excluded.mp_preapproval_id, status = 'pending', updated_at = excluded.updated_at`
      ).run(crypto.randomUUID(), userId, mpData.id, settings.membershipPriceBrl, now);

      res.json({
        configured: true,
        env: cfg.env,
        paymentMode: 'recurring',
        checkoutUrl,
        preapprovalId: mpData.id,
        status: 'pending',
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao conectar com o Mercado Pago.' });
    }
  });

  // Authoritative server-side status check against Mercado Pago API (supports Checkout Pro PIX/Boleto/Card & Preapproval)
  app.post('/api/subscriptions/sync', requireAuth, async (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const cfg = getMercadoPagoConfig();
    if (!cfg.tokenReady) {
      res.status(503).json({ error: 'Mercado Pago não configurado no servidor.' });
      return;
    }

    const body = (req.body || {}) as { paymentId?: string };
    const suppliedPaymentId = typeof body.paymentId === 'string' ? body.paymentId.trim() : '';

    const sub = db
      .prepare('SELECT mp_preapproval_id, status FROM subscriptions WHERE user_id = ?')
      .get(userId) as { mp_preapproval_id?: string | null; status?: string } | undefined;

    try {
      // 1) Direct Checkout Pro payment verification via payment_id / collection_id returned by Mercado Pago
      if (suppliedPaymentId && isSafeMercadoPagoId(suppliedPaymentId)) {
        const payRes = await fetch(
          `https://api.mercadopago.com/v1/payments/${encodeURIComponent(suppliedPaymentId)}`,
          { headers: { Authorization: `Bearer ${cfg.token}` } }
        );
        if (payRes.ok) {
          const payment = (await payRes.json()) as Record<string, unknown>;
          if (payment.external_reference && String(payment.external_reference) !== userId) {
            res.status(403).json({ error: 'Pagamento não pertence ao usuário autenticado.' });
            return;
          }
          const result = applyMercadoPagoUpdate({
            userId,
            preapprovalId: sub?.mp_preapproval_id || null,
            resourceId: suppliedPaymentId,
            mpStatus: String(payment.status || 'pending'),
            amountBrl: Number(payment.transaction_amount || getAdminSettingsObject().membershipPriceBrl),
            rawPayload: payment,
          });
          res.json({
            synced: true,
            status: result.status,
            currentPeriodEnd: result.currentPeriodEnd,
            paymentMethod: payment.payment_method_id ? String(payment.payment_method_id) : undefined,
          });
          return;
        }
      }

      const storedRef = sub?.mp_preapproval_id || '';

      // 2) If Checkout Pro preference (pref:...) or no preapproval ID, query Mercado Pago Payments Search by external_reference
      if (!storedRef || storedRef.startsWith('pref:')) {
        const searchRes = await fetch(
          `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(userId)}&sort=date_created&criteria=desc&limit=5`,
          { headers: { Authorization: `Bearer ${cfg.token}` } }
        );
        if (searchRes.ok) {
          const searchData = (await searchRes.json()) as { results?: Record<string, unknown>[] };
          const results = Array.isArray(searchData.results) ? searchData.results : [];
          const bestPayment =
            results.find((p) => String(p.status || '').toLowerCase() === 'approved') || results[0];
          if (bestPayment && bestPayment.id) {
            const result = applyMercadoPagoUpdate({
              userId,
              preapprovalId: storedRef || null,
              resourceId: String(bestPayment.id),
              mpStatus: String(bestPayment.status || 'pending'),
              amountBrl: Number(bestPayment.transaction_amount || getAdminSettingsObject().membershipPriceBrl),
              rawPayload: bestPayment,
            });
            res.json({
              synced: true,
              status: result.status,
              currentPeriodEnd: result.currentPeriodEnd,
              paymentMethod: bestPayment.payment_method_id ? String(bestPayment.payment_method_id) : undefined,
            });
            return;
          }
        }
        res.json({
          synced: false,
          status: sub?.status || 'none',
          message:
            'Aguardando confirmação do pagamento (PIX ou Boleto). Assim que o Mercado Pago aprovar, seu acesso é liberado automaticamente.',
        });
        return;
      }

      // 3) Recurring preapproval sync
      if (!isSafeMercadoPagoId(storedRef)) {
        res.json({ synced: false, status: sub?.status || 'none', message: 'Nenhuma assinatura vinculada.' });
        return;
      }

      const mpRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(storedRef)}`, {
        headers: { Authorization: `Bearer ${cfg.token}` },
      });
      if (!mpRes.ok) {
        res.status(502).json({ error: 'Não foi possível consultar o status atual no Mercado Pago.' });
        return;
      }
      const resource = (await mpRes.json()) as Record<string, unknown>;
      if (resource.external_reference && String(resource.external_reference) !== userId) {
        res.status(403).json({ error: 'Assinatura não pertence ao usuário autenticado.' });
        return;
      }

      const autoRec = (resource.auto_recurring || {}) as Record<string, unknown>;
      const result = applyMercadoPagoUpdate({
        userId,
        preapprovalId: storedRef,
        resourceId: storedRef,
        mpStatus: String(resource.status || 'pending'),
        amountBrl: Number(autoRec.transaction_amount || getAdminSettingsObject().membershipPriceBrl),
        nextPaymentDate: resource.next_payment_date ? String(resource.next_payment_date) : null,
        rawPayload: resource,
      });

      res.json({ synced: true, status: result.status, currentPeriodEnd: result.currentPeriodEnd });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao sincronizar pagamento.' });
    }
  });

  app.post('/api/subscriptions/cancel', requireAuth, async (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const sub = db.prepare('SELECT * FROM subscriptions WHERE user_id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;
    if (!sub || sub.status === 'none' || sub.status === 'cancelled') {
      res.status(400).json({ error: 'Não há assinatura ativa para cancelar.' });
      return;
    }

    const cfg = getMercadoPagoConfig();
    const mpId = String(sub.mp_preapproval_id || '');
    if (cfg.tokenReady && mpId && !mpId.startsWith('pref:') && isSafeMercadoPagoId(mpId)) {
      const mpRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(mpId)}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      }).catch(() => null);
      if (mpRes && !mpRes.ok && mpRes.status >= 500) {
        res.status(502).json({ error: 'O Mercado Pago não respondeu ao cancelamento agora. Tente novamente em instantes.' });
        return;
      }
    }

    const now = new Date().toISOString();
    db.prepare("UPDATE subscriptions SET status = 'cancelled', cancelled_at = ?, updated_at = ? WHERE user_id = ?").run(
      now,
      now,
      userId
    );
    res.json({ ok: true, status: 'cancelled', cancelledAt: now });
  });

  app.get('/api/subscriptions/history', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM payment_transactions WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json({
      transactions: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        mpPaymentId: r.mp_payment_id,
        amountBrl: Number(r.amount_brl),
        currency: r.currency,
        status: r.status,
        createdAt: r.created_at,
      })),
    });
  });

  // Official Mercado Pago Webhook — Timing-Safe HMAC-SHA256 + Idempotency + Authoritative API Verification
  app.post('/api/webhooks/mercadopago', async (req, res) => {
    const cfg = getMercadoPagoConfig();
    if (!cfg.webhookReady || !cfg.tokenReady) {
      res.status(503).json({ error: 'Credenciais de webhook do Mercado Pago não configuradas no servidor.' });
      return;
    }

    if (!verifyMercadoPagoHmac(req, cfg.webhookSecret)) {
      res.status(401).json({ error: 'Assinatura HMAC do Mercado Pago inválida ou ausente.' });
      return;
    }

    const eventType = String(req.body?.type || req.query.topic || req.body?.topic || '').toLowerCase();
    const resourceId = String(req.body?.data?.id || req.query['data.id'] || req.query.id || '');
    const eventId = String(req.body?.id || `${eventType}-${resourceId}`);

    if (!resourceId || !isSafeMercadoPagoId(resourceId)) {
      res.status(400).json({ error: 'Identificador de recurso inválido.' });
      return;
    }

    const alreadyProcessed = db.prepare('SELECT id FROM payment_transactions WHERE mp_event_id = ?').get(eventId);
    if (alreadyProcessed) {
      res.json({ received: true, idempotent: true });
      return;
    }

    try {
      let endpoint = '';
      if (eventType.includes('authorized_payment')) {
        endpoint = `https://api.mercadopago.com/authorized_payments/${encodeURIComponent(resourceId)}`;
      } else if (eventType.includes('preapproval')) {
        endpoint = `https://api.mercadopago.com/preapproval/${encodeURIComponent(resourceId)}`;
      } else if (eventType.includes('payment')) {
        endpoint = `https://api.mercadopago.com/v1/payments/${encodeURIComponent(resourceId)}`;
      }

      if (endpoint) {
        const verifyRes = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${cfg.token}` },
        });
        if (verifyRes.ok) {
          const resource = (await verifyRes.json()) as Record<string, unknown>;
          let userId = String(resource.external_reference || '');
          const preapprovalId = String(resource.preapproval_id || (eventType.includes('preapproval') ? resourceId : ''));

          // Fallback lookup via stored mp_preapproval_id for recurring authorized_payment renewals
          if (!userId && preapprovalId) {
            const subRow = db
              .prepare('SELECT user_id FROM subscriptions WHERE mp_preapproval_id = ?')
              .get(preapprovalId) as { user_id: string } | undefined;
            if (subRow) userId = subRow.user_id;
          }

          if (userId) {
            const autoRec = (resource.auto_recurring || {}) as Record<string, unknown>;
            const amountBrl = Number(
              resource.transaction_amount || autoRec.transaction_amount || getAdminSettingsObject().membershipPriceBrl
            );
            applyMercadoPagoUpdate({
              userId,
              preapprovalId: preapprovalId || null,
              resourceId,
              eventId,
              mpStatus: String(resource.status || 'pending'),
              amountBrl,
              nextPaymentDate: resource.next_payment_date ? String(resource.next_payment_date) : null,
              rawPayload: resource,
            });
          }
        }
      }
    } catch {
      // Keep webhook acknowledgement resilient while logging no secrets
    }

    res.json({ received: true });
  });

  // ---------------- ADMIN COMMAND CENTER ROUTES (STRICT ROLE CHECK) ----------------
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const totalStudents = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role != 'admin'").get() as { cnt: number }).cnt;
    const activeSubs = (db.prepare("SELECT COUNT(*) as cnt FROM subscriptions WHERE status IN ('active','authorized')").get() as { cnt: number }).cnt;
    const cancelledSubs = (db.prepare("SELECT COUNT(*) as cnt FROM subscriptions WHERE status = 'cancelled'").get() as { cnt: number }).cnt;
    const confirmedPayments = (db.prepare("SELECT COUNT(*) as cnt FROM payment_transactions WHERE status = 'approved'").get() as { cnt: number }).cnt;
    const pendingPayments = (db.prepare("SELECT COUNT(*) as cnt FROM payment_transactions WHERE status = 'pending'").get() as { cnt: number }).cnt;
    const settings = getAdminSettingsObject();
    const mrr = Number((activeSubs * settings.membershipPriceBrl).toFixed(2));

    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const newSignups7d = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE created_at >= ?").get(weekAgo) as { cnt: number }).cnt;

    const totalLessonsCompleted = (db.prepare('SELECT COUNT(*) as cnt FROM lesson_progress WHERE completed = 1').get() as { cnt: number }).cnt;
    const totalAttempts = (db.prepare('SELECT COUNT(*) as cnt FROM exam_attempts').get() as { cnt: number }).cnt;
    const avgScoreRow = db.prepare('SELECT AVG(score_percent) as avgScore FROM exam_attempts').get() as { avgScore: number | null };
    const totalCertificates = (db.prepare('SELECT COUNT(*) as cnt FROM certificates').get() as { cnt: number }).cnt;
    const totalChildProfiles = (db.prepare('SELECT COUNT(*) as cnt FROM child_profiles').get() as { cnt: number }).cnt;

    const topStudents = db
      .prepare(
        `SELECT u.id, u.full_name, u.email, u.current_level, u.xp_points, u.streak_days,
                (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.completed = 1) as lessons_done
         FROM users u WHERE u.role != 'admin' ORDER BY u.xp_points DESC LIMIT 6`
      )
      .all();

    const levelDistribution = db
      .prepare("SELECT current_level as level, COUNT(*) as count FROM users WHERE role != 'admin' GROUP BY current_level")
      .all();

    res.json({
      kpis: {
        totalStudents,
        activeSubs,
        cancelledSubs,
        confirmedPayments,
        pendingPayments,
        mrr,
        newSignups7d,
        totalLessonsCompleted,
        totalAttempts,
        averageExamScore: Math.round(avgScoreRow?.avgScore || 0),
        totalCertificates,
        totalChildProfiles,
      },
      topStudents,
      levelDistribution,
      settings,
    });
  });

  app.get('/api/admin/students', requireAdmin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const rows = db
      .prepare(
        `SELECT u.*, s.status as sub_status, s.price_brl,
                (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.user_id = u.id AND lp.completed = 1) as lessons_completed,
                (SELECT COUNT(*) FROM exam_attempts ea WHERE ea.user_id = u.id) as exams_taken,
                (SELECT COUNT(*) FROM certificates c WHERE c.user_id = u.id) as certs_count,
                (SELECT COUNT(*) FROM child_profiles cp JOIN guardians g ON g.id = cp.guardian_id WHERE g.user_id = u.id) as children_count
         FROM users u
         LEFT JOIN subscriptions s ON s.user_id = u.id
         ORDER BY u.created_at DESC`
      )
      .all() as Record<string, unknown>[];

    const filtered = q
      ? rows.filter(
          (r) =>
            String(r.full_name).toLowerCase().includes(q) ||
            String(r.email).toLowerCase().includes(q) ||
            String(r.current_level).toLowerCase().includes(q)
        )
      : rows;

    res.json({
      students: filtered.map((r) => ({
        ...mapProfile(r),
        subscriptionStatus: r.sub_status || 'none',
        lessonsCompleted: Number(r.lessons_completed || 0),
        examsTaken: Number(r.exams_taken || 0),
        certificatesCount: Number(r.certs_count || 0),
        childrenCount: Number(r.children_count || 0),
      })),
    });
  });

  app.patch('/api/admin/students/:id', requireAdmin, (req, res) => {
    const targetId = req.params.id;
    const { status, currentLevel, unlockedLevels } = req.body as {
      status?: 'active' | 'suspended';
      currentLevel?: CEFRLevel;
      unlockedLevels?: CEFRLevel[];
    };
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Estudante não encontrado.' });
      return;
    }
    db.prepare('UPDATE users SET status = ?, current_level = ?, unlocked_levels = ? WHERE id = ?').run(
      status || existing.status,
      currentLevel || existing.current_level,
      unlockedLevels ? JSON.stringify(unlockedLevels) : existing.unlocked_levels,
      targetId
    );
    res.json({ ok: true });
  });

  function sanitizeOptionalHttpUrl(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return trimmed.slice(0, 1000);
      }
    } catch {
      return '';
    }
    return '';
  }

  function insertCustomLessonRecord(body: Record<string, unknown>, now: string, preserveId = false): string {
    const rawId = preserveId && typeof body.id === 'string' ? body.id.trim() : '';
    const id = rawId && /^[a-zA-Z0-9_\-]{3,128}$/.test(rawId)
      ? rawId
      : `custom-${crypto.randomBytes(4).toString('hex')}`;
    const defaultVocab = [
      ['fluency', 'fluência', '/ˈfluː.ən.si/', 'noun', 'Daily reading strengthens natural fluency.'],
      ['clarity', 'clareza', '/ˈklær.ə.ti/', 'noun', 'Aim for clarity in every conversation.'],
      ['context', 'contexto', '/ˈkɒn.tekst/', 'noun', 'Learn new words inside meaningful context.'],
      ['practice', 'prática', '/ˈpræk.tɪs/', 'noun', 'Consistent practice builds lasting skill.'],
      ['progress', 'progresso', '/ˈprɒɡ.res/', 'noun', 'Track weekly progress on your dashboard.'],
    ];

    const category = ['main_journey', 'business', 'biblical', 'kids'].includes(String(body.category || ''))
      ? String(body.category)
      : String(body.courseId || '') === 'business-english'
        ? 'business'
        : String(body.courseId || '') === 'biblical-english'
          ? 'biblical'
          : String(body.courseId || '') === 'kids-english'
            ? 'kids'
            : 'main_journey';

    const courseId =
      typeof body.courseId === 'string' && body.courseId.trim()
        ? body.courseId.trim()
        : category === 'business'
          ? 'business-english'
          : category === 'biblical'
            ? 'biblical-english'
            : category === 'kids'
              ? 'kids-english'
              : 'english-master-journey';

    const rawCefr = String(body.cefr || (category === 'kids' ? 'KIDS' : category === 'main_journey' ? 'A1' : 'SPEC')).toUpperCase();
    const cefr = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'SPEC', 'KIDS'].includes(rawCefr) ? rawCefr : 'A1';
    const levelId =
      typeof body.levelId === 'string' && body.levelId.trim()
        ? body.levelId.trim()
        : category === 'business'
          ? 'level-business'
          : category === 'biblical'
            ? 'level-biblical'
            : category === 'kids'
              ? 'level-kids'
              : `level-${cefr.toLowerCase()}`;

    const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
    const title = (rawTitle || `Aula ${Number(body.lessonNumber || 1)} (${cefr})`).slice(0, 160);
    const grammarTopic = (typeof body.grammarTopic === 'string' && body.grammarTopic.trim()
      ? body.grammarTopic.trim()
      : 'Applied Communication & Structure'
    ).slice(0, 160);
    const transcription = typeof body.transcription === 'string' ? body.transcription.trim().slice(0, 20000) : '';
    const htmlContent = typeof body.htmlContent === 'string' ? body.htmlContent.slice(0, 80000) : '';
    const videoUrl = sanitizeOptionalHttpUrl(body.videoUrl);
    const youtubeUrl = sanitizeOptionalHttpUrl(body.youtubeUrl);
    const audioUrl = sanitizeOptionalHttpUrl(body.audioUrl);
    const materials = Array.isArray(body.materials)
      ? body.materials
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .map((m) => ({
            label: String(m.label || 'Material').slice(0, 120),
            url: sanitizeOptionalHttpUrl(m.url),
            type: m.type === 'pdf' || m.type === 'audio' ? m.type : 'link',
          }))
          .filter((m) => m.url)
      : [];
    const customObjectives = Array.isArray(body.customObjectives)
      ? body.customObjectives.map((o) => String(o || '').trim()).filter(Boolean).slice(0, 8)
      : [];

    const validSectionKeys = new Set(['video', 'reading', 'listening', 'speaking', 'writing', 'grammar', 'vocabulary', 'exercises']);
    const sectionOrder = Array.isArray(body.sectionOrder)
      ? body.sectionOrder.map(String).filter((k) => validSectionKeys.has(k))
      : [];
    const hiddenSections = Array.isArray(body.hiddenSections)
      ? body.hiddenSections.map(String).filter((k) => validSectionKeys.has(k))
      : [];
    const customSpeaking =
      body.customSpeaking && typeof body.customSpeaking === 'object' ? body.customSpeaking : null;
    const customQuiz = Array.isArray(body.customQuiz) ? body.customQuiz.slice(0, 40) : [];
    const writingModelAnswer =
      typeof body.writingModelAnswer === 'string' ? body.writingModelAnswer.trim().slice(0, 4000) : '';
    const sectionHtml: Record<string, string> = {};
    if (body.sectionHtml && typeof body.sectionHtml === 'object' && !Array.isArray(body.sectionHtml)) {
      const rawMap = body.sectionHtml as Record<string, unknown>;
      for (const key of validSectionKeys) {
        if (typeof rawMap[key] === 'string' && rawMap[key].trim()) {
          sectionHtml[key] = rawMap[key].slice(0, 20000);
        }
      }
    }
    const ttsAudios = Array.isArray(body.ttsAudios)
      ? body.ttsAudios
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .slice(0, 60)
          .map((c, idx) => ({
            id: String(c.id || `tts-${idx + 1}`).slice(0, 64),
            section: validSectionKeys.has(String(c.section || '')) ? String(c.section) : 'listening',
            title: String(c.title || `Áudio ${idx + 1}`).slice(0, 120),
            text: String(c.text || '').slice(0, 4000),
            accent: c.accent === 'en-GB' ? 'en-GB' : 'en-US',
            voiceGender: c.voiceGender === 'female' || c.voiceGender === 'male' ? c.voiceGender : 'auto',
            rate: Number.isFinite(Number(c.rate)) ? Math.min(1.35, Math.max(0.65, Number(c.rate))) : 0.95,
          }))
          .filter((c) => c.text.trim().length > 0)
      : [];

    db.prepare(
      `INSERT INTO custom_lessons (
        id, course_id, category, level_id, module_number, lesson_number, title, cefr, theme,
        grammar_topic, grammar_formula, grammar_note_pt, reading_headline, reading_text, reading_pt,
        listening_dialogue, writing_prompt_pt, writing_model_answer, focus_vocab_json,
        video_url, youtube_url, audio_url, transcription, html_content, materials_json, objectives_json,
        section_order_json, hidden_sections_json, speaking_json, exercises_json,
        section_html_json, tts_audios_json,
        is_free_preview, is_published, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        course_id = excluded.course_id,
        category = excluded.category,
        level_id = excluded.level_id,
        module_number = excluded.module_number,
        lesson_number = excluded.lesson_number,
        title = excluded.title,
        cefr = excluded.cefr,
        theme = excluded.theme,
        grammar_topic = excluded.grammar_topic,
        grammar_formula = excluded.grammar_formula,
        grammar_note_pt = excluded.grammar_note_pt,
        reading_headline = excluded.reading_headline,
        reading_text = excluded.reading_text,
        reading_pt = excluded.reading_pt,
        listening_dialogue = excluded.listening_dialogue,
        writing_prompt_pt = excluded.writing_prompt_pt,
        writing_model_answer = excluded.writing_model_answer,
        focus_vocab_json = excluded.focus_vocab_json,
        video_url = excluded.video_url,
        youtube_url = excluded.youtube_url,
        audio_url = excluded.audio_url,
        transcription = excluded.transcription,
        html_content = excluded.html_content,
        materials_json = excluded.materials_json,
        objectives_json = excluded.objectives_json,
        section_order_json = excluded.section_order_json,
        hidden_sections_json = excluded.hidden_sections_json,
        speaking_json = excluded.speaking_json,
        exercises_json = excluded.exercises_json,
        section_html_json = excluded.section_html_json,
        tts_audios_json = excluded.tts_audios_json,
        is_free_preview = excluded.is_free_preview,
        is_published = excluded.is_published,
        updated_at = excluded.updated_at`
    ).run(
      id,
      courseId,
      category,
      levelId,
      Math.max(1, Number(body.moduleNumber || 1)),
      Math.max(1, Number(body.lessonNumber || 61)),
      title,
      cefr,
      String(body.theme || 'Aula do Criador').slice(0, 160),
      grammarTopic,
      String(body.grammarFormula || 'Subject + Verb + Complement').slice(0, 240),
      String(body.grammarNotePt || 'Observe o padrão gramatical nos exemplos e na explicação desta aula.').slice(0, 4000),
      String(body.readingHeadline || title).slice(0, 180),
      String(body.readingText || `Welcome to "${title}". Practice applying ${grammarTopic} in natural English.`).slice(0, 15000),
      String(body.readingPt || `Bem-vindo à aula "${title}". Pratique aplicando ${grammarTopic} no inglês cotidiano.`).slice(0, 15000),
      String(body.listeningDialogue || transcription || `Teacher: Today our focus is ${title}. Listen and repeat aloud.`).slice(0, 15000),
      String(body.writingPromptPt || `Escreva um parágrafo em inglês sobre "${title}".`).slice(0, 2000),
      writingModelAnswer,
      JSON.stringify(Array.isArray(body.focusVocab) && body.focusVocab.length ? body.focusVocab : defaultVocab),
      videoUrl,
      youtubeUrl,
      audioUrl,
      transcription,
      htmlContent,
      JSON.stringify(materials),
      JSON.stringify(customObjectives),
      JSON.stringify(sectionOrder),
      JSON.stringify(hiddenSections),
      JSON.stringify(customSpeaking),
      JSON.stringify(customQuiz),
      JSON.stringify(sectionHtml),
      JSON.stringify(ttsAudios),
      body.isFreePreview ? 1 : 0,
      body.isPublished === false ? 0 : 1,
      now
    );

    return id;
  }

  app.get('/api/admin/custom-lessons', requireAdmin, (_req, res) => {
    const rows = db.prepare('SELECT * FROM custom_lessons ORDER BY updated_at DESC').all() as Record<string, unknown>[];
    res.json({
      lessons: rows.map(mapCustomLessonRow),
    });
  });

  app.post('/api/admin/custom-lessons', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const hasAnyContent = Boolean(
      (typeof body.title === 'string' && body.title.trim()) ||
        (typeof body.youtubeUrl === 'string' && body.youtubeUrl.trim()) ||
        (typeof body.videoUrl === 'string' && body.videoUrl.trim()) ||
        (typeof body.audioUrl === 'string' && body.audioUrl.trim()) ||
        (typeof body.htmlContent === 'string' && body.htmlContent.trim()) ||
        (typeof body.readingText === 'string' && body.readingText.trim()) ||
        (typeof body.transcription === 'string' && body.transcription.trim()) ||
        (typeof body.listeningDialogue === 'string' && body.listeningDialogue.trim()) ||
        (typeof body.grammarTopic === 'string' && body.grammarTopic.trim()) ||
        (typeof body.writingPromptPt === 'string' && body.writingPromptPt.trim()) ||
        (Array.isArray(body.focusVocab) && body.focusVocab.length > 0) ||
        (Array.isArray(body.customQuiz) && body.customQuiz.length > 0) ||
        (body.sectionHtml && typeof body.sectionHtml === 'object' && Object.keys(body.sectionHtml as Record<string, unknown>).length > 0) ||
        (Array.isArray(body.ttsAudios) && body.ttsAudios.length > 0)
    );
    if (!hasAnyContent) {
      res.status(400).json({ error: 'Preencha ao menos um bloco ou campo para criar a aula.' });
      return;
    }

    const now = new Date().toISOString();
    const id = insertCustomLessonRecord(body, now);
    const createdRow = db.prepare('SELECT * FROM custom_lessons WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ id, ok: true, lesson: mapCustomLessonRow(createdRow) });
  });

  // Guaranteed atomic bulk creation (supports unlimited topics, YouTube links, audio/video links, full lessons, JSON, or HTML blocks)
  app.post('/api/admin/custom-lessons/bulk', requireAdmin, (req, res) => {
    const { lessons } = (req.body || {}) as { lessons?: Record<string, unknown>[] };
    if (!Array.isArray(lessons) || lessons.length === 0) {
      res.status(400).json({ error: 'Nenhuma aula válida encontrada para criação em massa.' });
      return;
    }
    if (lessons.length > 500) {
      res.status(400).json({ error: 'Por segurança, envie até 500 aulas por lote (você pode enviar quantos lotes quiser).' });
      return;
    }

    const now = new Date().toISOString();
    const runBatch = db.transaction((items: Record<string, unknown>[]) => {
      const createdIds: string[] = [];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const id = insertCustomLessonRecord(item, now);
        createdIds.push(id);
      }
      return createdIds;
    });

    const ids = runBatch(lessons);
    const createdLessons = ids
      .map((createdId) => db.prepare('SELECT * FROM custom_lessons WHERE id = ?').get(createdId) as Record<string, unknown> | undefined)
      .filter((r): r is Record<string, unknown> => Boolean(r))
      .map(mapCustomLessonRow);
    res.status(201).json({ ok: true, count: ids.length, ids, lessons: createdLessons });
  });

  // Idempotent restore/sync endpoint (preserves exact IDs after serverless cold starts)
  app.post('/api/admin/custom-lessons/sync', requireAdmin, (req, res) => {
    const { lessons } = (req.body || {}) as { lessons?: Record<string, unknown>[] };
    if (!Array.isArray(lessons) || lessons.length === 0) {
      res.json({ ok: true, synced: 0 });
      return;
    }
    const now = new Date().toISOString();
    const runSync = db.transaction((items: Record<string, unknown>[]) => {
      let synced = 0;
      for (const item of items.slice(0, 500)) {
        if (!item || typeof item !== 'object') continue;
        insertCustomLessonRecord(item, now, true);
        synced += 1;
      }
      return synced;
    });
    const synced = runSync(lessons);
    res.json({ ok: true, synced });
  });

  app.put('/api/admin/custom-lessons/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM custom_lessons WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    const b = (req.body || {}) as Record<string, unknown>;
    if (!existing) {
      const now = new Date().toISOString();
      const restoredId = insertCustomLessonRecord({ ...b, id }, now, true);
      const restoredRow = db.prepare('SELECT * FROM custom_lessons WHERE id = ?').get(restoredId) as Record<string, unknown>;
      res.json({ ok: true, lesson: mapCustomLessonRow(restoredRow) });
      return;
    }
    const validSectionKeys = new Set(['video', 'reading', 'listening', 'speaking', 'writing', 'grammar', 'vocabulary', 'exercises']);
    const cleanSectionHtml =
      b.sectionHtml !== undefined
        ? JSON.stringify(
            b.sectionHtml && typeof b.sectionHtml === 'object' && !Array.isArray(b.sectionHtml)
              ? Object.fromEntries(
                  Object.entries(b.sectionHtml as Record<string, unknown>)
                    .filter(([k, v]) => validSectionKeys.has(k) && typeof v === 'string' && v.trim())
                    .map(([k, v]) => [k, String(v).slice(0, 20000)])
                )
              : {}
          )
        : String(existing.section_html_json || '{}');
    const cleanTtsAudios =
      b.ttsAudios !== undefined
        ? JSON.stringify(Array.isArray(b.ttsAudios) ? b.ttsAudios.slice(0, 60) : [])
        : String(existing.tts_audios_json || '[]');

    db.prepare(
      `UPDATE custom_lessons
       SET title = ?, course_id = ?, category = ?, level_id = ?, module_number = ?, lesson_number = ?,
           cefr = ?, theme = ?, grammar_topic = ?, grammar_formula = ?, grammar_note_pt = ?,
           reading_headline = ?, reading_text = ?, reading_pt = ?, listening_dialogue = ?,
           writing_prompt_pt = ?, writing_model_answer = ?, focus_vocab_json = ?,
           video_url = ?, youtube_url = ?, audio_url = ?, transcription = ?, html_content = ?,
           materials_json = ?, objectives_json = ?, section_order_json = ?, hidden_sections_json = ?,
           speaking_json = ?, exercises_json = ?, section_html_json = ?, tts_audios_json = ?,
           is_free_preview = ?, is_published = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      String(b.title ?? existing.title),
      String(b.courseId ?? existing.course_id),
      String(b.category ?? existing.category),
      String(b.levelId ?? existing.level_id),
      Number(b.moduleNumber ?? existing.module_number),
      Number(b.lessonNumber ?? existing.lesson_number),
      String(b.cefr ?? existing.cefr),
      String(b.theme ?? existing.theme),
      String(b.grammarTopic ?? existing.grammar_topic),
      String(b.grammarFormula ?? existing.grammar_formula),
      String(b.grammarNotePt ?? existing.grammar_note_pt),
      String(b.readingHeadline ?? existing.reading_headline ?? existing.title),
      String(b.readingText ?? existing.reading_text),
      String(b.readingPt ?? existing.reading_pt),
      String(b.listeningDialogue ?? existing.listening_dialogue),
      String(b.writingPromptPt ?? existing.writing_prompt_pt),
      b.writingModelAnswer !== undefined ? String(b.writingModelAnswer || '') : String(existing.writing_model_answer || ''),
      b.focusVocab !== undefined
        ? JSON.stringify(Array.isArray(b.focusVocab) ? b.focusVocab : [])
        : String(existing.focus_vocab_json || '[]'),
      b.videoUrl !== undefined ? sanitizeOptionalHttpUrl(b.videoUrl) : String(existing.video_url || ''),
      b.youtubeUrl !== undefined ? sanitizeOptionalHttpUrl(b.youtubeUrl) : String(existing.youtube_url || ''),
      b.audioUrl !== undefined ? sanitizeOptionalHttpUrl(b.audioUrl) : String(existing.audio_url || ''),
      b.transcription !== undefined ? String(b.transcription || '') : String(existing.transcription || ''),
      b.htmlContent !== undefined ? String(b.htmlContent || '') : String(existing.html_content || ''),
      b.materials !== undefined ? JSON.stringify(Array.isArray(b.materials) ? b.materials : []) : String(existing.materials_json || '[]'),
      b.customObjectives !== undefined ? JSON.stringify(Array.isArray(b.customObjectives) ? b.customObjectives : []) : String(existing.objectives_json || '[]'),
      b.sectionOrder !== undefined
        ? JSON.stringify(Array.isArray(b.sectionOrder) ? b.sectionOrder.map(String).filter((k) => validSectionKeys.has(k)) : [])
        : String(existing.section_order_json || '[]'),
      b.hiddenSections !== undefined
        ? JSON.stringify(Array.isArray(b.hiddenSections) ? b.hiddenSections.map(String).filter((k) => validSectionKeys.has(k)) : [])
        : String(existing.hidden_sections_json || '[]'),
      b.customSpeaking !== undefined
        ? JSON.stringify(b.customSpeaking && typeof b.customSpeaking === 'object' ? b.customSpeaking : null)
        : String(existing.speaking_json || 'null'),
      b.customQuiz !== undefined
        ? JSON.stringify(Array.isArray(b.customQuiz) ? b.customQuiz.slice(0, 40) : [])
        : String(existing.exercises_json || '[]'),
      cleanSectionHtml,
      cleanTtsAudios,
      b.isFreePreview !== undefined ? (b.isFreePreview ? 1 : 0) : existing.is_free_preview,
      b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : existing.is_published,
      new Date().toISOString(),
      id
    );
    const updatedRow = db.prepare('SELECT * FROM custom_lessons WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ ok: true, lesson: mapCustomLessonRow(updatedRow) });
  });

  app.delete('/api/admin/custom-lessons/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM custom_lessons WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // Creator password change endpoint (verifies current scrypt hash before updating)
  app.post('/api/admin/change-password', requireAdmin, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = (req.body || {}) as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Informe a senha atual e uma nova senha com no mínimo 6 caracteres.' });
      return;
    }
    const row = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.authUser!.id) as
      | { id: string; password_hash: string }
      | undefined;
    if (!row || !verifySecret(currentPassword, row.password_hash)) {
      res.status(401).json({ error: 'A senha atual informada está incorreta.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashSecret(newPassword), row.id);
    res.json({ ok: true, message: 'Senha do administrador atualizada com segurança!' });
  });

  app.get('/api/admin/payments', requireAdmin, (_req, res) => {
    const subscriptions = db
      .prepare(
        `SELECT s.*, u.full_name, u.email
         FROM subscriptions s JOIN users u ON u.id = s.user_id
         ORDER BY s.updated_at DESC`
      )
      .all();
    const transactions = db
      .prepare(
        `SELECT t.*, u.full_name, u.email
         FROM payment_transactions t JOIN users u ON u.id = t.user_id
         ORDER BY t.created_at DESC LIMIT 100`
      )
      .all();
    res.json({ subscriptions, transactions });
  });

  app.get('/api/admin/mercadopago/status', requireAdmin, async (_req, res) => {
    const cfg = getMercadoPagoConfig();
    const settings = getAdminSettingsObject();
    let accountCheck: { ok: boolean; nickname?: string; siteId?: string } = { ok: false };

    if (cfg.tokenReady) {
      try {
        const meRes = await fetch('https://api.mercadopago.com/users/me', {
          headers: { Authorization: `Bearer ${cfg.token}` },
        });
        if (meRes.ok) {
          const me = (await meRes.json()) as { nickname?: string; site_id?: string };
          accountCheck = { ok: true, nickname: me.nickname, siteId: me.site_id };
        }
      } catch {
        accountCheck = { ok: false };
      }
    }

    res.json({
      tokenConfigured: cfg.tokenReady,
      webhookConfigured: cfg.webhookReady,
      env: cfg.env,
      planId: cfg.planId || null,
      priceBrl: settings.membershipPriceBrl,
      billingCycle: 'Acesso 30 dias (PIX, Boleto, Cartão) ou Mensal Recorrente',
      acceptedMethods: ['PIX', 'Boleto Bancário', 'Cartão de Crédito', 'Cartão de Débito', 'Saldo Mercado Pago'],
      webhookUrl: cfg.webhookUrl,
      backUrl: cfg.backUrl,
      recommendedTopics: ['payment', 'subscription_preapproval', 'subscription_authorized_payment'],
      accountCheck,
    });
  });

  app.post('/api/admin/mercadopago/create-plan', requireAdmin, async (_req, res) => {
    const cfg = getMercadoPagoConfig();
    const settings = getAdminSettingsObject();
    if (!cfg.tokenReady) {
      res.status(503).json({
        error: 'Configure MERCADOPAGO_ACCESS_TOKEN nos Segredos do servidor (Settings → Secrets) antes de criar o plano mensal.',
      });
      return;
    }

    try {
      const mpRes = await fetch('https://api.mercadopago.com/preapproval_plan', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: 'Fluent Immersion - Plano Mensal (A1-C2)',
          auto_recurring: {
            frequency: 1,
            frequency_type: 'months',
            transaction_amount: Number(settings.membershipPriceBrl.toFixed(2)),
            currency_id: 'BRL',
          },
          back_url: cfg.backUrl,
        }),
      });

      const data = (await mpRes.json()) as { id?: string; init_point?: string; message?: string };
      if (!mpRes.ok || !data.id) {
        res.status(502).json({
          error: data.message || 'O Mercado Pago recusou a criação do plano mensal. Verifique seu Access Token e APP_URL.',
        });
        return;
      }

      const now = new Date().toISOString();
      db.prepare(
        'INSERT INTO admin_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
      ).run('mp_preapproval_plan_id', JSON.stringify(data.id), now);

      res.json({
        ok: true,
        planId: data.id,
        initPoint: data.init_point || null,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar plano no Mercado Pago.' });
    }
  });

  app.post('/api/admin/mercadopago/test-checkout', requireAdmin, async (req: AuthedRequest, res) => {
    const cfg = getMercadoPagoConfig();
    const settings = getAdminSettingsObject();
    if (!cfg.tokenReady) {
      res.status(503).json({
        ok: false,
        error: 'MERCADOPAGO_ACCESS_TOKEN ainda não está configurado nos Segredos do servidor (Settings → Secrets).',
      });
      return;
    }

    const body = (req.body || {}) as { payerEmail?: string; paymentMode?: 'checkout_pro' | 'recurring' };
    const testEmail = (body.payerEmail || 'gestorpaid@gmail.com').trim().toLowerCase();
    const paymentMode: 'checkout_pro' | 'recurring' =
      body.paymentMode === 'recurring' ? 'recurring' : 'checkout_pro';
    const unitPrice = Number(settings.membershipPriceBrl.toFixed(2));
    const isHttpsPublic = cfg.publicBaseUrl.startsWith('https://');

    try {
      if (paymentMode === 'checkout_pro') {
        const prefPayload: Record<string, unknown> = {
          items: [
            {
              id: 'fluent-immersion-test-30d',
              title: 'Fluent Immersion - Acesso 30 dias (PIX/Boleto)',
              quantity: 1,
              currency_id: 'BRL',
              unit_price: unitPrice,
            },
          ],
          payer: { email: testEmail },
          external_reference: `admin-test-${req.authUser!.id}`,
          statement_descriptor: 'FLUENT IMMERSION',
          payment_methods: {
            excluded_payment_methods: [],
            excluded_payment_types: [],
            installments: 12,
          },
          back_urls: {
            success: `${cfg.publicBaseUrl}/payment/success`,
            pending: `${cfg.publicBaseUrl}/payment/pending`,
            failure: `${cfg.publicBaseUrl}/subscription`,
          },
        };
        if (isHttpsPublic) {
          prefPayload.auto_return = 'approved';
          prefPayload.notification_url = cfg.webhookUrl;
        }

        const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(prefPayload),
        });

        const mpData = (await mpRes.json()) as {
          id?: string;
          init_point?: string;
          sandbox_init_point?: string;
          message?: string;
          cause?: { description?: string }[];
        };

        const checkoutUrl = cfg.env === 'sandbox' ? mpData.sandbox_init_point || mpData.init_point : mpData.init_point;
        if (!mpRes.ok || !checkoutUrl || !mpData.id) {
          const detail = mpData.cause?.[0]?.description || mpData.message;
          res.status(502).json({
            ok: false,
            error: detail || 'O Mercado Pago recusou a criação do Checkout Pro (PIX/Boleto/Cartão).',
          });
          return;
        }

        res.json({
          ok: true,
          env: cfg.env,
          paymentMode: 'checkout_pro',
          preapprovalId: mpData.id,
          checkoutUrl,
          priceBrl: settings.membershipPriceBrl,
        });
        return;
      }

      const mpRes = await fetch('https://api.mercadopago.com/preapproval', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: 'Fluent Immersion - Teste Checkout Mensal',
          external_reference: `admin-test-${req.authUser!.id}`,
          payer_email: testEmail,
          auto_recurring: {
            frequency: 1,
            frequency_type: 'months',
            transaction_amount: unitPrice,
            currency_id: 'BRL',
          },
          back_url: cfg.backUrl,
          status: 'pending',
        }),
      });

      const mpData = (await mpRes.json()) as {
        id?: string;
        init_point?: string;
        sandbox_init_point?: string;
        message?: string;
        cause?: { description?: string }[];
      };

      const checkoutUrl = cfg.env === 'sandbox' ? mpData.sandbox_init_point || mpData.init_point : mpData.init_point;
      if (!mpRes.ok || !checkoutUrl || !mpData.id) {
        const detail = mpData.cause?.[0]?.description || mpData.message;
        res.status(502).json({
          ok: false,
          error:
            detail ||
            'O Mercado Pago recusou a criação do checkout de teste. Verifique se o Access Token e o e-mail de pagador pertencem ao mesmo ambiente (Produção ou Sandbox).',
        });
        return;
      }

      res.json({
        ok: true,
        env: cfg.env,
        paymentMode: 'recurring',
        preapprovalId: mpData.id,
        checkoutUrl,
        priceBrl: settings.membershipPriceBrl,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Erro ao testar checkout.' });
    }
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const { minExamPassScore, aiDailyLimit, subscriptionGraceDays, placementUnlocksLevel } = req.body as {
      minExamPassScore?: number;
      aiDailyLimit?: number;
      subscriptionGraceDays?: number;
      placementUnlocksLevel?: boolean;
    };
    const now = new Date().toISOString();
    const upsert = db.prepare(
      'INSERT INTO admin_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
    );
    if (minExamPassScore !== undefined) {
      upsert.run('min_exam_pass_score', JSON.stringify(Math.max(50, Math.min(100, Number(minExamPassScore)))), now);
    }
    if (aiDailyLimit !== undefined) {
      upsert.run('ai_daily_limit', JSON.stringify(Math.max(1, Math.min(500, Number(aiDailyLimit)))), now);
    }
    if (subscriptionGraceDays !== undefined) {
      upsert.run('subscription_grace_days', JSON.stringify(Math.max(0, Math.min(30, Number(subscriptionGraceDays)))), now);
    }
    if (placementUnlocksLevel !== undefined) {
      upsert.run('placement_unlocks_level', JSON.stringify(Boolean(placementUnlocksLevel)), now);
    }
    res.json({ settings: getAdminSettingsObject() });
  });

  app.put('/api/admin/module-orders', requireAdmin, (req, res) => {
    const { moduleOrders } = (req.body || {}) as { moduleOrders?: Record<string, unknown> };
    if (!moduleOrders || typeof moduleOrders !== 'object' || Array.isArray(moduleOrders)) {
      res.status(400).json({ error: 'Formato inválido para ordenação de módulos.' });
      return;
    }

    const sanitized: Record<string, string[]> = {};
    for (const [key, list] of Object.entries(moduleOrders)) {
      const cleanKey = String(key || '').trim().slice(0, 64);
      if (!cleanKey || !Array.isArray(list)) continue;
      const cleanIds = Array.from(new Set(list.map((id) => String(id || '').trim()).filter(Boolean))).slice(0, 50);
      if (cleanIds.length > 0) {
        sanitized[cleanKey] = cleanIds;
      }
    }

    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO admin_settings (key, value_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at'
    ).run('module_orders', JSON.stringify(sanitized), now);

    res.json({ ok: true, moduleOrders: getAdminSettingsObject().moduleOrders });
  });

  // Ensure unmatched /api/* endpoints always return JSON 404 rather than HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota da API não encontrada.' });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  // ---------------- VITE DEV MIDDLEWARE / STATIC PROD SERVING ----------------
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FLUENT IMMERSION server running at http://0.0.0.0:${PORT}`);
  });
}

const isDirectEntry =
  !process.env.VERCEL &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error('Failed to start FLUENT IMMERSION server:', err);
    process.exit(1);
  });
}
