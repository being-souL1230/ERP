import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const courseIdParam = url.searchParams.get("courseId");
  const dateParam =
    url.searchParams.get("date") || new Date().toISOString().slice(0, 10);

  try {
    const allStudents = db
      .prepare("SELECT * FROM students")
      .all() as Row[];
    const allCourses = db.prepare("SELECT * FROM courses").all() as Row[];

    let selectedCourseRaw: Row | undefined = allCourses[0];
    if (courseIdParam) {
      const found = allCourses.find((c) => c.id === Number(courseIdParam));
      if (found) selectedCourseRaw = found;
    }

    const selectedCourse = selectedCourseRaw
      ? toCamel(selectedCourseRaw)
      : null;

    let records: Row[] = [];
    if (selectedCourseRaw) {
      records = db
        .prepare(
          "SELECT * FROM attendance_records WHERE course_id = ? AND date = ?"
        )
        .all(selectedCourseRaw.id, dateParam) as Row[];
    }

    const roster = allStudents.map((st) => {
      const rec = records.find((r) => r.student_id === st.id);
      return {
        studentId: st.id,
        fullName: st.full_name,
        rollNumber: st.roll_number,
        department: st.department,
        overallAttendance: st.attendance_rate,
        avatarUrl: st.avatar_url,
        status: rec ? rec.status : "present",
        remarks: rec ? rec.remarks : "",
        recordId: rec ? rec.id : null,
      };
    });

    const presentCount = roster.filter((r) => r.status === "present").length;
    const lateCount = roster.filter((r) => r.status === "late").length;
    const absentCount = roster.filter((r) => r.status === "absent").length;
    const excusedCount = roster.filter((r) => r.status === "excused").length;

    return NextResponse.json({
      course: selectedCourse,
      date: dateParam,
      courses: toCamelAll(allCourses),
      roster,
      stats: {
        total: roster.length,
        present: presentCount,
        late: lateCount,
        absent: absentCount,
        excused: excusedCount,
        presentPercent:
          roster.length > 0
            ? Math.round(
                ((presentCount + lateCount * 0.5) / roster.length) * 100
              )
            : 100,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { courseId, date, updates } = body;

    if (!courseId || !date || !Array.isArray(updates)) {
      return NextResponse.json(
        { error: "Invalid parameters" },
        { status: 400 }
      );
    }

    for (const item of updates) {
      const existing = db
        .prepare(
          "SELECT * FROM attendance_records WHERE course_id = ? AND student_id = ? AND date = ? LIMIT 1"
        )
        .get(Number(courseId), Number(item.studentId), date) as
        | Row
        | undefined;

      if (existing) {
        db.prepare(
          "UPDATE attendance_records SET status = ?, remarks = ? WHERE id = ?"
        ).run(item.status, item.remarks || "", existing.id);
      } else {
        db.prepare(
          `INSERT INTO attendance_records (course_id, student_id, date, status, remarks)
           VALUES (?, ?, ?, ?, ?)`
        ).run(
          Number(courseId),
          Number(item.studentId),
          date,
          item.status,
          item.remarks || ""
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Attendance saved successfully",
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
