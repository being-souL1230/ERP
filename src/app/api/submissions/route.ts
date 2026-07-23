import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const assignmentId = url.searchParams.get("assignmentId");

  try {
    let all = db
      .prepare("SELECT * FROM submissions ORDER BY id DESC")
      .all() as Row[];

    if (assignmentId) {
      all = all.filter((s) => s.assignment_id === Number(assignmentId));
    }

    return NextResponse.json({ submissions: toCamelAll(all) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { assignmentId, studentId, studentName, studentRoll, content } = body;

    const result = db
      .prepare(
        `INSERT INTO submissions
           (assignment_id, student_id, student_name, student_roll,
            content, submitted_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(assignmentId),
        studentId ? Number(studentId) : null,
        studentName || "Student",
        studentRoll || "",
        content || "Submitted assignment.",
        new Date().toISOString().slice(0, 16).replace("T", " "),
        "submitted"
      );

    const created = toCamel(
      db
        .prepare("SELECT * FROM submissions WHERE id = ?")
        .get(result.lastInsertRowid) as Row
    );

    return NextResponse.json({ submission: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, grade, feedback } = body;

    db.prepare(
      "UPDATE submissions SET grade = ?, feedback = ?, status = ? WHERE id = ?"
    ).run(Number(grade), feedback || "Good submission.", "graded", Number(id));

    const updated = toCamel(
      db.prepare("SELECT * FROM submissions WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ submission: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
