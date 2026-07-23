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
  const feeStatus = url.searchParams.get("feeStatus");

  try {
    let all = db
      .prepare("SELECT * FROM students ORDER BY id DESC")
      .all() as Row[];

    if (search) {
      const q = search.toLowerCase();
      all = all.filter(
        (s) =>
          (s.full_name as string).toLowerCase().includes(q) ||
          (s.email as string).toLowerCase().includes(q) ||
          (s.roll_number as string).toLowerCase().includes(q)
      );
    }
    if (department && department !== "all") {
      all = all.filter((s) => s.department === department);
    }
    if (feeStatus && feeStatus !== "all") {
      all = all.filter((s) => s.fee_status === feeStatus);
    }

    return NextResponse.json({ students: toCamelAll(all) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      email,
      rollNumber,
      department,
      semester,
      cgpa,
      attendanceRate,
      feeStatus,
      phone,
    } = body;

    if (!fullName || !email || !rollNumber) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fullName)}`;

    const userResult = db
      .prepare(
        `INSERT INTO users (email, password_hash, full_name, role, department, avatar_url, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        email,
        "password123",
        fullName,
        "student",
        department || "Finance & Accounting",
        avatarUrl,
        phone || "+1 (555) 000-0000"
      );

    const userId = userResult.lastInsertRowid;

    const stuResult = db
      .prepare(
        `INSERT INTO students
           (user_id, full_name, email, roll_number, department, semester,
            batch, cgpa, attendance_rate, fee_status, section, phone, avatar_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        fullName,
        email,
        rollNumber,
        department || "Finance & Accounting",
        Number(semester) || 6,
        "2024-2026",
        String(cgpa || "3.75"),
        Number(attendanceRate) || 85,
        feeStatus || "paid",
        "A",
        phone || "",
        avatarUrl
      );

    const newStudent = toCamel(
      db
        .prepare("SELECT * FROM students WHERE id = ?")
        .get(stuResult.lastInsertRowid) as Row
    );

    return NextResponse.json({ student: newStudent }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      fullName,
      email,
      rollNumber,
      department,
      semester,
      cgpa,
      attendanceRate,
      feeStatus,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Missing student ID" },
        { status: 400 }
      );
    }

    db.prepare(
      `UPDATE students
       SET full_name = ?, email = ?, roll_number = ?, department = ?,
           semester = ?, cgpa = ?, attendance_rate = ?, fee_status = ?
       WHERE id = ?`
    ).run(
      fullName,
      email,
      rollNumber,
      department,
      Number(semester),
      String(cgpa),
      Number(attendanceRate),
      feeStatus,
      Number(id)
    );

    const updated = toCamel(
      db.prepare("SELECT * FROM students WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ student: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing ID" }, { status: 400 });
    }

    db.prepare("DELETE FROM students WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
