import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const globalForDb = globalThis as typeof globalThis & {
  __vscmsDb?: Database.Database;
};

function createDb(): Database.Database {
  const instance = new Database(path.join(dataDir, "vscms.db"));
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");

  instance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      department TEXT NOT NULL DEFAULT 'Computer Science & AI',
      avatar_url TEXT,
      phone TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      roll_number TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL,
      semester INTEGER NOT NULL DEFAULT 6,
      batch TEXT NOT NULL DEFAULT '2022-2026',
      cgpa TEXT NOT NULL DEFAULT '3.75',
      attendance_rate INTEGER NOT NULL DEFAULT 88,
      fee_status TEXT NOT NULL DEFAULT 'paid',
      section TEXT NOT NULL DEFAULT 'A',
      phone TEXT,
      avatar_url TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faculty (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      employee_id TEXT NOT NULL UNIQUE,
      department TEXT NOT NULL,
      designation TEXT NOT NULL DEFAULT 'Associate Professor',
      specialization TEXT,
      cabin_number TEXT DEFAULT 'B-304',
      phone TEXT,
      avatar_url TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      department TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 4,
      semester INTEGER NOT NULL DEFAULT 6,
      faculty_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      faculty_name TEXT,
      room TEXT NOT NULL DEFAULT 'LH-101',
      schedule_days TEXT NOT NULL DEFAULT 'Mon, Wed, Fri',
      schedule_time TEXT NOT NULL DEFAULT '10:00 AM - 11:30 AM',
      max_capacity INTEGER NOT NULL DEFAULT 60,
      enrolled_count INTEGER NOT NULL DEFAULT 42,
      syllabus_summary TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'present',
      remarks TEXT,
      marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
      course_code TEXT,
      course_title TEXT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      due_date TEXT NOT NULL,
      max_points INTEGER NOT NULL DEFAULT 100,
      weightage TEXT DEFAULT '15%',
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_by_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      student_name TEXT,
      student_roll TEXT,
      content TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      grade INTEGER,
      feedback TEXT,
      status TEXT NOT NULL DEFAULT 'submitted',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      domain TEXT NOT NULL DEFAULT 'AI & Machine Learning',
      mentor_faculty_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      mentor_name TEXT,
      lead_student_name TEXT NOT NULL,
      team_members TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress',
      completion_percentage INTEGER NOT NULL DEFAULT 40,
      github_url TEXT,
      demo_url TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'academic',
      author_name TEXT NOT NULL DEFAULT 'Dean Office',
      target_role TEXT NOT NULL DEFAULT 'all',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fee_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
      student_name TEXT NOT NULL,
      roll_number TEXT NOT NULL,
      semester INTEGER NOT NULL DEFAULT 6,
      amount_due TEXT NOT NULL DEFAULT '6500',
      amount_paid TEXT NOT NULL DEFAULT '6500',
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'paid',
      last_payment_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  return instance;
}

export const db: Database.Database =
  globalForDb.__vscmsDb ?? createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__vscmsDb = db;
}

export default db;
