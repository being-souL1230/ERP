import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const department = url.searchParams.get("department");

  try {
    let all = db
      .prepare("SELECT * FROM courses ORDER BY id DESC")
      .all() as Row[];

    if (search) {
      const q = search.toLowerCase();
      all = all.filter(
        (c) =>
          (c.title as string).toLowerCase().includes(q) ||
          (c.code as string).toLowerCase().includes(q)
      );
    }
    if (department && department !== "all") {
      all = all.filter((c) => c.department === department);
    }

    return NextResponse.json({ courses: toCamelAll(all) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      code,
      title,
      department,
      credits,
      semester,
      facultyName,
      room,
      scheduleDays,
      scheduleTime,
      maxCapacity,
      syllabusSummary,
    } = body;

    const result = db
      .prepare(
        `INSERT INTO courses
           (code, title, department, credits, semester, faculty_name,
            room, schedule_days, schedule_time, max_capacity, enrolled_count, syllabus_summary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        code,
        title,
        department || "Computer Science",
        Number(credits) || 4,
        Number(semester) || 6,
        facultyName || "TBA",
        room || "LH-101",
        scheduleDays || "Mon, Wed, Fri",
        scheduleTime || "10:00 AM - 11:30 AM",
        Number(maxCapacity) || 60,
        0,
        syllabusSummary || null
      );

    const created = toCamel(
      db
        .prepare("SELECT * FROM courses WHERE id = ?")
        .get(result.lastInsertRowid) as Row
    );

    return NextResponse.json({ course: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      title,
      department,
      credits,
      room,
      scheduleDays,
      scheduleTime,
      maxCapacity,
    } = body;

    db.prepare(
      `UPDATE courses
       SET title = ?, department = ?, credits = ?, room = ?,
           schedule_days = ?, schedule_time = ?, max_capacity = ?
       WHERE id = ?`
    ).run(
      title,
      department,
      Number(credits),
      room,
      scheduleDays,
      scheduleTime,
      Number(maxCapacity),
      Number(id)
    );

    const updated = toCamel(
      db.prepare("SELECT * FROM courses WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ course: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

    db.prepare("DELETE FROM courses WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
