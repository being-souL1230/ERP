import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const courseId = url.searchParams.get("courseId");

  try {
    let all = db
      .prepare("SELECT * FROM assignments ORDER BY id DESC")
      .all() as Row[];

    if (courseId && courseId !== "all") {
      all = all.filter((a) => a.course_id === Number(courseId));
    }

    const allSubmissions = db.prepare("SELECT * FROM submissions").all() as Row[];

    const enriched = toCamelAll(all).map((item) => {
      const subs = allSubmissions.filter(
        (s) => s.assignment_id === (item as Row).id
      );
      const graded = subs.filter((s) => s.status === "graded");
      return {
        ...item,
        submissionCount: subs.length,
        gradedCount: graded.length,
      };
    });

    return NextResponse.json({ assignments: enriched });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      courseId,
      courseCode,
      courseTitle,
      title,
      description,
      dueDate,
      maxPoints,
      weightage,
      createdByName,
    } = body;

    const result = db
      .prepare(
        `INSERT INTO assignments
           (course_id, course_code, course_title, title, description,
            due_date, max_points, weightage, status, created_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(courseId) || 1,
        courseCode || "MKT-301",
        courseTitle || "Management Course",
        title,
        description,
        dueDate,
        Number(maxPoints) || 100,
        weightage || "15%",
        "published",
        createdByName || "Faculty Instructor"
      );

    const created = toCamel(
      db
        .prepare("SELECT * FROM assignments WHERE id = ?")
        .get(result.lastInsertRowid) as Row
    );

    return NextResponse.json({ assignment: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, title, description, dueDate, maxPoints, status } = body;

    db.prepare(
      `UPDATE assignments
       SET title = ?, description = ?, due_date = ?, max_points = ?, status = ?
       WHERE id = ?`
    ).run(title, description, dueDate, Number(maxPoints), status, Number(id));

    const updated = toCamel(
      db.prepare("SELECT * FROM assignments WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ assignment: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

    db.prepare("DELETE FROM assignments WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
