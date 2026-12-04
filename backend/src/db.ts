import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function createDatabase(dbPath?: string): DatabaseSync {
  const defaultPath = process.env.VERCEL
    ? path.join('/tmp', 'cyberquest.db')
    : path.resolve(BACKEND_ROOT, 'data', 'cyberquest.db');
  const resolvedPath = dbPath ?? defaultPath;

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      phone TEXT UNIQUE,
      google_sub TEXT UNIQUE,
      username TEXT NOT NULL,
      password_hash TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      user_type TEXT,
      age INTEGER,
      age_group TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      interests_json TEXT NOT NULL DEFAULT '[]',
      skill_level TEXT NOT NULL DEFAULT 'Beginner',
      total_xp INTEGER NOT NULL DEFAULT 0,
      current_streak INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      leaderboard_opt_in INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      email TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mobile_otps (
      phone TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      resend_count INTEGER NOT NULL DEFAULT 0,
      window_started_at TEXT NOT NULL,
      last_sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS game_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      score INTEGER NOT NULL,
      max_score INTEGER NOT NULL,
      accuracy INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      incorrect_count INTEGER NOT NULL,
      xp_earned INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1,
      concepts_json TEXT NOT NULL DEFAULT '[]',
      improve_json TEXT NOT NULL DEFAULT '[]',
      answers_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      user_id TEXT NOT NULL,
      badge_id TEXT NOT NULL,
      unlocked_at TEXT NOT NULL,
      PRIMARY KEY (user_id, badge_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_mission_claims (
      user_id TEXT NOT NULL,
      mission_date TEXT NOT NULL,
      mission_id TEXT NOT NULL,
      xp_awarded INTEGER NOT NULL,
      claimed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, mission_date, mission_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_days (
      user_id TEXT NOT NULL,
      date_key TEXT NOT NULL,
      PRIMARY KEY (user_id, date_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS active_drafts (
      user_id TEXT PRIMARY KEY,
      game_id TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      current_step INTEGER NOT NULL,
      total_steps INTEGER NOT NULL,
      current_score INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS character_customization (
      user_id TEXT PRIMARY KEY,
      character_id TEXT NOT NULL DEFAULT 'char-guardian',
      outfit_id TEXT NOT NULL DEFAULT 'outfit-cyan',
      backpack_id TEXT NOT NULL DEFAULT 'pack-grid',
      accessory_id TEXT NOT NULL DEFAULT 'acc-pulse',
      shoes_id TEXT NOT NULL DEFAULT 'shoes-street',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weekly_mission_claims (
      user_id TEXT NOT NULL,
      week_key TEXT NOT NULL,
      mission_id TEXT NOT NULL,
      xp_awarded INTEGER NOT NULL,
      claimed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, week_key, mission_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Safe non-destructive migration for pre-existing CyberQuest SQLite files
  const cols = db.prepare('PRAGMA table_info(users);').all() as Array<{
    name: string;
    notnull: number;
  }>;
  const colMap = new Map(cols.map((c) => [c.name, c]));
  const emailCol = colMap.get('email');
  const needsTableRebuild =
    (emailCol && emailCol.notnull === 1) ||
    !colMap.has('phone') ||
    !colMap.has('google_sub') ||
    !colMap.has('user_type') ||
    !colMap.has('age') ||
    !colMap.has('updated_at');

  if (needsTableRebuild) {
    db.exec('PRAGMA foreign_keys = OFF;');
    try {
      db.exec(`
        BEGIN TRANSACTION;
        CREATE TABLE users_migrated (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE,
          phone TEXT UNIQUE,
          google_sub TEXT UNIQUE,
          username TEXT NOT NULL,
          password_hash TEXT,
          auth_provider TEXT NOT NULL DEFAULT 'email',
          user_type TEXT,
          age INTEGER,
          age_group TEXT,
          onboarding_completed INTEGER NOT NULL DEFAULT 0,
          interests_json TEXT NOT NULL DEFAULT '[]',
          skill_level TEXT NOT NULL DEFAULT 'Beginner',
          total_xp INTEGER NOT NULL DEFAULT 0,
          current_streak INTEGER NOT NULL DEFAULT 0,
          last_active_date TEXT,
          leaderboard_opt_in INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL DEFAULT ''
        );
        INSERT INTO users_migrated (
          id, email, phone, google_sub, username, password_hash, auth_provider,
          user_type, age, age_group, onboarding_completed, interests_json,
          skill_level, total_xp, current_streak, last_active_date,
          leaderboard_opt_in, created_at, updated_at
        )
        SELECT
          id,
          email,
          ${colMap.has('phone') ? 'phone' : 'NULL'},
          ${colMap.has('google_sub') ? 'google_sub' : 'NULL'},
          username,
          password_hash,
          auth_provider,
          ${colMap.has('user_type') ? 'user_type' : 'NULL'},
          ${colMap.has('age') ? 'age' : 'NULL'},
          age_group,
          onboarding_completed,
          interests_json,
          skill_level,
          total_xp,
          current_streak,
          last_active_date,
          leaderboard_opt_in,
          created_at,
          ${colMap.has('updated_at') ? "CASE WHEN updated_at = '' THEN created_at ELSE updated_at END" : 'created_at'}
        FROM users;
        DROP TABLE users;
        ALTER TABLE users_migrated RENAME TO users;
        COMMIT;
      `);
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
    CREATE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub);
  `);

  return db;
}
