import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET() {
  ensureSeedData();
  try {
    const studentList = db.prepare("SELECT * FROM students").all() as Row[];
    const facultyList = db.prepare("SELECT * FROM faculty").all() as Row[];
    const courseList = db.prepare("SELECT * FROM courses").all() as Row[];
    const projectList = db.prepare("SELECT * FROM projects").all() as Row[];
    const feeList = db.prepare("SELECT * FROM fee_records").all() as Row[];
    const announceList = db
      .prepare("SELECT * FROM announcements ORDER BY id DESC LIMIT 5")
      .all() as Row[];

    const totalStudents = studentList.length;
    const totalFaculty = facultyList.length;
    const activeCourses = courseList.length;
    const totalProjects = projectList.length;

    let avgAttendance = 88.5;
    if (studentList.length > 0) {
      const sum = studentList.reduce(
        (acc, curr) => acc + ((curr.attendance_rate as number) || 0),
        0
      );
      avgAttendance = Math.round((sum / studentList.length) * 10) / 10;
    }

    const paidCount = feeList.filter((f) => f.status === "paid").length;
    const feeCollectionRate =
      feeList.length > 0
        ? Math.round((paidCount / feeList.length) * 100)
        : 92;

    const weeklyAttendanceData = [
      { day: "Mon", cs: 94, robotics: 91, overall: 92.5 },
      { day: "Tue", cs: 92, robotics: 88, overall: 90.0 },
      { day: "Wed", cs: 96, robotics: 93, overall: 94.5 },
      { day: "Thu", cs: 89, robotics: 86, overall: 87.5 },
      { day: "Fri", cs: 91, robotics: 89, overall: 90.0 },
    ];

    const departmentStats = [
      { department: "Finance & Accounting", students: 1240, avgCgpa: 3.82, attendance: 92 },
      { department: "Marketing Management", students: 860, avgCgpa: 3.65, attendance: 86 },
      { department: "Business Analytics", students: 540, avgCgpa: 3.74, attendance: 90 },
      { department: "Operations & SCM", students: 480, avgCgpa: 3.58, attendance: 84 },
    ];

    const gradeDistribution = [
      { grade: "A+ (90-100%)", count: 42, color: "#10b981" },
      { grade: "A (80-89%)", count: 68, color: "#3b82f6" },
      { grade: "B (70-79%)", count: 35, color: "#8b5cf6" },
      { grade: "C (60-69%)", count: 12, color: "#f59e0b" },
      { grade: "Below 60%", count: 4, color: "#ef4444" },
    ];

    const projectBreakdown = [
      { status: "Completed", count: projectList.filter((p) => p.status === "completed").length },
      { status: "Under Review", count: projectList.filter((p) => p.status === "under_review").length },
      { status: "In Progress", count: projectList.filter((p) => p.status === "in_progress").length },
      { status: "Ideation", count: projectList.filter((p) => p.status === "ideation").length },
    ];

    const lowAttendanceStudents = toCamelAll(
      studentList.filter((s) => (s.attendance_rate as number) < 75)
    );

    return NextResponse.json({
      summary: {
        totalStudents,
        totalFaculty,
        activeCourses,
        totalProjects,
        avgAttendance,
        feeCollectionRate,
      },
      charts: {
        weeklyAttendanceData,
        departmentStats,
        gradeDistribution,
        projectBreakdown,
      },
      lowAttendanceAlerts: lowAttendanceStudents,
      recentAnnouncements: toCamelAll(announceList),
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
