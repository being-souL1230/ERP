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
      .prepare("SELECT * FROM faculty ORDER BY id DESC")
      .all() as Row[];

    if (search) {
      const q = search.toLowerCase();
      all = all.filter(
        (f) =>
          (f.full_name as string).toLowerCase().includes(q) ||
          (f.email as string).toLowerCase().includes(q) ||
          ((f.specialization as string) || "").toLowerCase().includes(q)
      );
    }
    if (department && department !== "all") {
      all = all.filter((f) => f.department === department);
    }

    return NextResponse.json({ faculty: toCamelAll(all) });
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
      employeeId,
      department,
      designation,
      specialization,
      cabinNumber,
      phone,
    } = body;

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
        "faculty",
        department || "Finance & Accounting",
        avatarUrl,
        phone || "+1 (555) 123-4567"
      );

    const userId = userResult.lastInsertRowid;

    const facResult = db
      .prepare(
        `INSERT INTO faculty
           (user_id, full_name, email, employee_id, department, designation,
            specialization, cabin_number, phone, avatar_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        fullName,
        email,
        employeeId || `FAC-${Math.floor(100 + Math.random() * 900)}`,
        department || "Finance & Accounting",
        designation || "Associate Professor",
        specialization || "General Management",
        cabinNumber || "Tower A - 302",
        phone || "",
        avatarUrl
      );

    const newFaculty = toCamel(
      db
        .prepare("SELECT * FROM faculty WHERE id = ?")
        .get(facResult.lastInsertRowid) as Row
    );

    return NextResponse.json({ faculty: newFaculty }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, fullName, email, department, designation, specialization, cabinNumber } = body;

    db.prepare(
      `UPDATE faculty
       SET full_name = ?, email = ?, department = ?, designation = ?,
           specialization = ?, cabin_number = ?
       WHERE id = ?`
    ).run(fullName, email, department, designation, specialization, cabinNumber, Number(id));

    const updated = toCamel(
      db.prepare("SELECT * FROM faculty WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ faculty: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

    db.prepare("DELETE FROM faculty WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
