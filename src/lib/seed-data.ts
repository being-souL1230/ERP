import { db } from "@/db";
import { toCamel } from "@/db/utils";

type Row = Record<string, unknown>;

function insertUser(data: {
  email: string;
  passwordHash: string;
  fullName: string;
  role: string;
  department: string;
  avatarUrl?: string | null;
  phone?: string | null;
}): Row {
  const result = db
    .prepare(
      `INSERT INTO users (email, password_hash, full_name, role, department, avatar_url, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.email,
      data.passwordHash,
      data.fullName,
      data.role,
      data.department,
      data.avatarUrl ?? null,
      data.phone ?? null
    );
  return toCamel(
    db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid) as Row
  );
}

function insertStudent(data: {
  userId: number;
  fullName: string;
  email: string;
  rollNumber: string;
  department: string;
  semester: number;
  batch: string;
  cgpa: string;
  attendanceRate: number;
  feeStatus: string;
  section: string;
  phone?: string | null;
  avatarUrl?: string | null;
}): Row {
  const result = db
    .prepare(
      `INSERT INTO students
         (user_id, full_name, email, roll_number, department, semester, batch,
          cgpa, attendance_rate, fee_status, section, phone, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.userId,
      data.fullName,
      data.email,
      data.rollNumber,
      data.department,
      data.semester,
      data.batch,
      data.cgpa,
      data.attendanceRate,
      data.feeStatus,
      data.section,
      data.phone ?? null,
      data.avatarUrl ?? null
    );
  return toCamel(
    db.prepare("SELECT * FROM students WHERE id = ?").get(result.lastInsertRowid) as Row
  );
}

function insertFaculty(data: {
  userId: number;
  fullName: string;
  email: string;
  employeeId: string;
  department: string;
  designation: string;
  specialization?: string | null;
  cabinNumber?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
}): Row {
  const result = db
    .prepare(
      `INSERT INTO faculty
         (user_id, full_name, email, employee_id, department, designation,
          specialization, cabin_number, phone, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.userId,
      data.fullName,
      data.email,
      data.employeeId,
      data.department,
      data.designation,
      data.specialization ?? null,
      data.cabinNumber ?? null,
      data.phone ?? null,
      data.avatarUrl ?? null
    );
  return toCamel(
    db.prepare("SELECT * FROM faculty WHERE id = ?").get(result.lastInsertRowid) as Row
  );
}

function insertCourse(data: {
  code: string;
  title: string;
  department: string;
  credits: number;
  semester: number;
  facultyId?: number | null;
  facultyName?: string | null;
  room: string;
  scheduleDays: string;
  scheduleTime: string;
  maxCapacity: number;
  enrolledCount: number;
  syllabusSummary?: string | null;
}): Row {
  const result = db
    .prepare(
      `INSERT INTO courses
         (code, title, department, credits, semester, faculty_id, faculty_name,
          room, schedule_days, schedule_time, max_capacity, enrolled_count, syllabus_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.code,
      data.title,
      data.department,
      data.credits,
      data.semester,
      data.facultyId ?? null,
      data.facultyName ?? null,
      data.room,
      data.scheduleDays,
      data.scheduleTime,
      data.maxCapacity,
      data.enrolledCount,
      data.syllabusSummary ?? null
    );
  return toCamel(
    db.prepare("SELECT * FROM courses WHERE id = ?").get(result.lastInsertRowid) as Row
  );
}

/**
 * Seeds the VSCMS ERP with realistic B-School data. If an older seed is detected
 * (legacy CS401 course code) or the database is empty, all tables are wiped and
 * the fresh management-studies dataset is loaded. Otherwise it no-ops so that
 * user-created CRUD rows persist.
 */
export function ensureSeedData(): { message: string; seeded?: boolean; error?: string } {
  try {
    const userCount = (
      db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number }
    ).count;

    const hasLegacy = !!db.prepare("SELECT 1 FROM courses WHERE code = 'CS401' LIMIT 1").get();

    if (userCount > 0 && !hasLegacy) {
      return { message: "VSCMS data present", seeded: false };
    }

    console.log("[VSCMS] (Re)seeding management-studies dataset…");

    // Wipe all data (children first to respect foreign keys)
    db.exec(`
      DELETE FROM fee_records;
      DELETE FROM announcements;
      DELETE FROM projects;
      DELETE FROM submissions;
      DELETE FROM assignments;
      DELETE FROM attendance_records;
      DELETE FROM courses;
      DELETE FROM faculty;
      DELETE FROM students;
      DELETE FROM users;
      DELETE FROM sqlite_sequence WHERE name IN (
        'users','students','faculty','courses','attendance_records',
        'assignments','submissions','projects','announcements','fee_records'
      );
    `);

    // ---- Users / personas -------------------------------------------------
    const adminUser = insertUser({
      email: "director@vscms.edu",
      passwordHash: "password123",
      fullName: "Dr. Aradhana Verma",
      role: "admin",
      department: "Director's Office",
      avatarUrl:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00001",
    });

    const facultyElena = insertUser({
      email: "e.rostova@vscms.edu",
      passwordHash: "password123",
      fullName: "Prof. Elena Rostova",
      role: "faculty",
      department: "Marketing Management",
      avatarUrl:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00002",
    });

    const facultyMarcus = insertUser({
      email: "m.vance@vscms.edu",
      passwordHash: "password123",
      fullName: "Dr. Marcus Vance",
      role: "faculty",
      department: "Operations & SCM",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00003",
    });

    const studentAarav = insertUser({
      email: "aarav.r@vscms.edu",
      passwordHash: "password123",
      fullName: "Aarav Rivera",
      role: "student",
      department: "Business Analytics",
      avatarUrl:
        "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00004",
    });

    const studentSophia = insertUser({
      email: "sophia.c@vscms.edu",
      passwordHash: "password123",
      fullName: "Sophia Chen",
      role: "student",
      department: "Marketing Management",
      avatarUrl:
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00005",
    });

    const studentDavid = insertUser({
      email: "david.k@vscms.edu",
      passwordHash: "password123",
      fullName: "David Kim",
      role: "student",
      department: "Operations & SCM",
      avatarUrl:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
      phone: "+91 98100 00006",
    });

    // ---- Faculty profiles -------------------------------------------------
    insertFaculty({
      userId: facultyElena.id as number,
      fullName: "Prof. Elena Rostova",
      email: "e.rostova@vscms.edu",
      employeeId: "FAC-108",
      department: "Marketing Management",
      designation: "Professor of Marketing",
      specialization: "Consumer Behaviour & Brand Strategy",
      cabinNumber: "Block B · 402",
      phone: "+91 98100 00002",
      avatarUrl:
        "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80",
    });

    insertFaculty({
      userId: facultyMarcus.id as number,
      fullName: "Dr. Marcus Vance",
      email: "m.vance@vscms.edu",
      employeeId: "FAC-114",
      department: "Operations & SCM",
      designation: "Professor & Area Chair",
      specialization: "Supply Chain Analytics & Lean Operations",
      cabinNumber: "Block C · 210",
      phone: "+91 98100 00003",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
    });

    // ---- Student profiles -------------------------------------------------
    function mkStudent(
      userId: number,
      fullName: string,
      email: string,
      rollNumber: string,
      department: string,
      cgpa: string,
      attendanceRate: number,
      feeStatus: "paid" | "partial" | "overdue",
      avatarUrl: string,
      program: "MBA" | "BBA" = "MBA"
    ): Row {
      return insertStudent({
        userId,
        fullName,
        email,
        rollNumber,
        department,
        semester: program === "MBA" ? 3 : 5,
        batch: program === "MBA" ? "2024-2026" : "2022-2026",
        cgpa,
        attendanceRate,
        feeStatus,
        section: "A",
        phone: "+91 98100 00000",
        avatarUrl,
      });
    }

    const sAarav = mkStudent(
      studentAarav.id as number,
      "Aarav Rivera",
      "aarav.r@vscms.edu",
      "MBA2024-088",
      "Business Analytics",
      "3.88",
      91,
      "paid",
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80"
    );
    const sSophia = mkStudent(
      studentSophia.id as number,
      "Sophia Chen",
      "sophia.c@vscms.edu",
      "MBA2024-042",
      "Marketing Management",
      "3.94",
      96,
      "paid",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80"
    );
    const sDavid = mkStudent(
      studentDavid.id as number,
      "David Kim",
      "david.k@vscms.edu",
      "MBA2024-105",
      "Operations & SCM",
      "3.42",
      72,
      "partial",
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80"
    );

    const extras = [
      {
        name: "Priya Sharma",
        email: "priya.s@vscms.edu",
        roll: "MBA2024-019",
        dept: "Finance & Accounting",
        cgpa: "3.79",
        att: 89,
        fee: "paid" as const,
        avatar:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
        program: "MBA" as const,
      },
      {
        name: "Lucas Bennett",
        email: "lucas.b@vscms.edu",
        roll: "MBA2024-054",
        dept: "Finance & Accounting",
        cgpa: "3.65",
        att: 68,
        fee: "overdue" as const,
        avatar:
          "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80",
        program: "MBA" as const,
      },
      {
        name: "Amara Okonjo",
        email: "amara.o@vscms.edu",
        roll: "BBA2022-071",
        dept: "Human Resource Mgmt",
        cgpa: "3.91",
        att: 94,
        fee: "paid" as const,
        avatar:
          "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80",
        program: "BBA" as const,
      },
      {
        name: "Zack Miller",
        email: "zack.m@vscms.edu",
        roll: "MBA2024-033",
        dept: "Operations & SCM",
        cgpa: "3.55",
        att: 82,
        fee: "paid" as const,
        avatar:
          "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80",
        program: "MBA" as const,
      },
    ];

    const extraStudents: Row[] = [];
    for (const row of extras) {
      const u = insertUser({
        email: row.email,
        passwordHash: "password123",
        fullName: row.name,
        role: "student",
        department: row.dept,
        avatarUrl: row.avatar,
      });
      const s = mkStudent(
        u.id as number,
        row.name,
        row.email,
        row.roll,
        row.dept,
        row.cgpa,
        row.att,
        row.fee,
        row.avatar,
        row.program
      );
      extraStudents.push(s);
    }

    const allStudents = [sAarav, sSophia, sDavid, ...extraStudents];

    // ---- Courses (management curriculum) ---------------------------------
    const cFM = insertCourse({
      code: "FM-201",
      title: "Financial Management & Valuation",
      department: "Finance & Accounting",
      credits: 4,
      semester: 3,
      facultyId: facultyElena.id as number,
      facultyName: "Dr. A. Verma",
      room: "Lecture Hall 1",
      scheduleDays: "Mon, Wed, Fri",
      scheduleTime: "09:00 – 10:30",
      maxCapacity: 60,
      enrolledCount: 52,
      syllabusSummary:
        "Time value of money, capital budgeting, cost of capital, DCF valuation, working capital and dividend policy.",
    });

    const cMKT = insertCourse({
      code: "MKT-301",
      title: "Marketing Strategy & Brand Management",
      department: "Marketing Management",
      credits: 4,
      semester: 3,
      facultyId: facultyElena.id as number,
      facultyName: "Prof. Elena Rostova",
      room: "Lecture Hall 3",
      scheduleDays: "Tue, Thu",
      scheduleTime: "11:00 – 12:30",
      maxCapacity: 55,
      enrolledCount: 49,
      syllabusSummary:
        "STP, 4Ps, brand equity models, positioning, go-to-market design, pricing architecture and case method.",
    });

    const cOPS = insertCourse({
      code: "OPS-301",
      title: "Operations & Supply Chain Management",
      department: "Operations & SCM",
      credits: 3,
      semester: 3,
      facultyId: facultyMarcus.id as number,
      facultyName: "Dr. Marcus Vance",
      room: "Case Room 2",
      scheduleDays: "Mon, Wed",
      scheduleTime: "14:00 – 15:30",
      maxCapacity: 50,
      enrolledCount: 44,
      syllabusSummary:
        "Process analysis, inventory models, forecasting, lean, Six Sigma, network design and procurement strategy.",
    });

    const cBA = insertCourse({
      code: "BA-401",
      title: "Business Analytics & Decision Making",
      department: "Business Analytics",
      credits: 3,
      semester: 3,
      facultyId: facultyElena.id as number,
      facultyName: "Dr. R. Iyer",
      room: "Analytics Lab 2",
      scheduleDays: "Tue, Thu",
      scheduleTime: "14:00 – 15:30",
      maxCapacity: 45,
      enrolledCount: 42,
      syllabusSummary:
        "Regression, classification, clustering, A/B testing, dashboards and decision trees with live datasets.",
    });

    // ---- Attendance records ----------------------------------------------
    const todayStr = new Date().toISOString().slice(0, 10);
    const prev1 = new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10);
    const prev2 = new Date(Date.now() - 86400000 * 4).toISOString().slice(0, 10);

    const insertAttendance = db.prepare(`
      INSERT INTO attendance_records (course_id, student_id, date, status, remarks, marked_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const stu of allStudents) {
      const todayStatus =
        stu.id === sDavid.id
          ? "absent"
          : stu.rollNumber === "MBA2024-054"
          ? "late"
          : "present";
      insertAttendance.run(
        cFM.id, stu.id, todayStr, todayStatus,
        todayStatus === "late" ? "Joined 12 min late" : todayStatus === "absent" ? "Unexcused" : "On time",
        facultyElena.id
      );
      insertAttendance.run(cFM.id, stu.id, prev1, "present", "Verified", facultyElena.id);
      insertAttendance.run(
        cMKT.id, stu.id, prev2,
        stu.id === sDavid.id ? "late" : "present",
        "Case discussion",
        facultyElena.id
      );
    }

    // ---- Assignments (case studies) --------------------------------------
    const insertAssignment = db.prepare(`
      INSERT INTO assignments
        (course_id, course_code, course_title, title, description,
         due_date, max_points, weightage, status, created_by, created_by_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const a1Result = insertAssignment.run(
      cMKT.id, "MKT-301", "Marketing Strategy & Brand Management",
      "Case Study — Pricing Dilemma at a D2C FMCG Brand",
      "Analyse the margin-vs-volume trade-off for a direct-to-consumer snacks brand and present a 3-tier pricing architecture with elasticity assumptions.",
      "2025-04-05", 100, "20%", "published", facultyElena.id, "Prof. Elena Rostova"
    );
    const a1Id = a1Result.lastInsertRowid;

    const a2Result = insertAssignment.run(
      cBA.id, "BA-401", "Business Analytics & Decision Making",
      "Lab 3 — Churn Prediction on Telecom Dataset",
      "Build a logistic regression and a gradient-boosted model on the supplied telco dataset; submit a 2-page memo with lift chart and business recommendation.",
      "2025-04-12", 100, "15%", "published", facultyElena.id, "Dr. R. Iyer"
    );
    const a2Id = a2Result.lastInsertRowid;

    insertAssignment.run(
      cOPS.id, "OPS-301", "Operations & Supply Chain Management",
      "Milestone 2 — Network Redesign for a Retail Chain",
      "Propose a 3-echelon distribution network minimising total landed cost while keeping 95% service level; show your linear-program formulation.",
      "2025-04-18", 100, "15%", "published", facultyMarcus.id, "Dr. Marcus Vance"
    );

    // ---- Submissions ------------------------------------------------------
    const insertSub = db.prepare(`
      INSERT INTO submissions
        (assignment_id, student_id, student_name, student_roll,
         content, submitted_at, grade, feedback, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSub.run(
      a1Id, sAarav.id, "Aarav Rivera", "MBA2024-088",
      "Submitted deck + spreadsheet: 3-tier pricing with 11% projected margin uplift.",
      "2025-03-24 14:32", 96,
      "Sharp elasticity reasoning. The sensitivity table on page 6 was excellent.",
      "graded"
    );
    insertSub.run(
      a1Id, sSophia.id, "Sophia Chen", "MBA2024-042",
      "Brand-equity framing + pricing ladder; competitor benchmark included.",
      "2025-03-24 11:15", 98,
      "Impeccable structure and very strong recommendation. Model answer.",
      "graded"
    );
    insertSub.run(
      a2Id, sAarav.id, "Aarav Rivera", "MBA2024-088",
      "Memo + notebook link. XGBoost AUC 0.81, top-10% lift 3.4x.",
      "2025-03-26 09:10", null, null, "submitted"
    );

    // ---- Capstone / consulting projects ----------------------------------
    const insertProject = db.prepare(`
      INSERT INTO projects
        (title, description, domain, mentor_faculty_id, mentor_name,
         lead_student_name, team_members, status, completion_percentage,
         github_url, demo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProject.run(
      "Go-to-Market Strategy for a D2C Personal-Care Brand",
      "Live consulting engagement: channel mix, pricing, influencer plan and 12-month P&L for a seed-stage D2C brand.",
      "Marketing Consulting",
      facultyElena.id, "Prof. Elena Rostova",
      "Sophia Chen", "Sophia Chen, Priya Sharma",
      "under_review", 92,
      "https://github.com/vscms-consulting/d2c-gtm",
      "https://vscms.dev/gtm"
    );
    insertProject.run(
      "Supply-Chain Network Redesign for a QSR Chain",
      "Re-optimise warehouse locations and last-mile routing for a 120-outlet quick-service restaurant chain.",
      "Operations & SCM",
      facultyMarcus.id, "Dr. Marcus Vance",
      "Aarav Rivera", "Aarav Rivera, David Kim, Zack Miller",
      "in_progress", 78,
      "https://github.com/vscms-consulting/qsr-network",
      "https://vscms.dev/qsr"
    );
    insertProject.run(
      "Credit-Risk Scorecard for a Fintech Lender",
      "Build a WoE/IV-based scorecard with reject-inference and a board-ready policy document.",
      "Finance & Analytics",
      facultyElena.id, "Dr. A. Verma",
      "Priya Sharma", "Priya Sharma, Lucas Bennett",
      "in_progress", 60,
      "https://github.com/vscms-consulting/risk-scorecard",
      "https://vscms.dev/risk"
    );
    insertProject.run(
      "People-Analytics Dashboard for Attrition",
      "HR analytics capstone: attrition drivers, flight-risk model and a retention playbook.",
      "HR Analytics",
      facultyMarcus.id, "Dr. M. Vance",
      "Amara Okonjo", "Amara Okonjo, Sophia Chen",
      "completed", 100,
      "https://github.com/vscms-consulting/people-analytics",
      "https://vscms.dev/hr"
    );

    // ---- Announcements ----------------------------------------------------
    const insertAnnouncement = db.prepare(`
      INSERT INTO announcements (title, content, category, author_name, target_role, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertAnnouncement.run(
      "Mid-Term Examination Timetable Released (Trimester II)",
      "The mid-term timetable is live on the student portal. Case-study submissions close 48 hours before the written exam in each course.",
      "academic", "Examinations Office", "all", "Today"
    );
    insertAnnouncement.run(
      "Case-O-Mania 2025 — National B-School Case Competition",
      "Registrations open for VSCMS's flagship case competition. ₹2.5L prize pool, 40 partner colleges, live jury from industry.",
      "event", "Student Council", "students", "Yesterday"
    );
    insertAnnouncement.run(
      "URGENT — Campus Wi-Fi Maintenance, Saturday 02:00–06:00",
      "The academic block wireless controllers will be upgraded. Plan offline study; the LMS may be intermittently unavailable.",
      "urgent", "IT Services", "all", "2 days ago"
    );
    insertAnnouncement.run(
      "HUL Summer Internship Drive — Shortlist Out",
      "The shortlist for the Hindustan Unilever summer internship process is published. Round 1 guesstimate is on 28 Apr, 10:00 in LH-2.",
      "placement", "Placements Cell", "students", "3 days ago"
    );

    // ---- Fee records ------------------------------------------------------
    const insertFee = db.prepare(`
      INSERT INTO fee_records
        (student_id, student_name, roll_number, semester,
         amount_due, amount_paid, due_date, status, last_payment_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const stu of allStudents) {
      insertFee.run(
        stu.id,
        stu.fullName,
        stu.rollNumber,
        stu.semester,
        "145000.00",
        stu.feeStatus === "paid"
          ? "145000.00"
          : stu.feeStatus === "partial"
          ? "72500.00"
          : "0.00",
        "2025-04-30",
        stu.feeStatus,
        stu.feeStatus !== "overdue" ? "2025-02-15" : null
      );
    }

    console.log("[VSCMS] Seed complete.");
    return { message: "VSCMS dataset seeded", seeded: true };
  } catch (error) {
    console.error("[VSCMS] Seed error:", error);
    return { error: String(error), message: "Seed failed" };
  }
}
