import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function POST(request: Request) {
  ensureSeedData();
  try {
    const body = await request.json().catch(() => ({}));
    let { email, password, role } = body as {
      email?: string;
      password?: string;
      role?: string;
    };
    email = (email || "").toString().trim().toLowerCase();
    password = (password || "").toString();

    // Role-based quick-login uses the default password for that role.
    if (role && !email) {
      email =
        role === "admin"
          ? "director@vscms.edu"
          : role === "faculty"
          ? "e.rostova@vscms.edu"
          : "aarav.r@vscms.edu";
      if (!password) password = role;
    }

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const raw = db
      .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
      .get(email) as Row | undefined;

    if (!raw) {
      return NextResponse.json(
        { error: "No account found with that email" },
        { status: 404 }
      );
    }

    const user = toCamel<Row>(raw);

    const expected =
      user.role === "admin"
        ? "admin"
        : user.role === "faculty"
        ? "faculty"
        : "student";

    if (password !== expected) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    let studentMeta = null;
    let facultyMeta = null;

    if (user.role === "student") {
      const st = db
        .prepare("SELECT * FROM students WHERE user_id = ? LIMIT 1")
        .get(user.id as number) as Row | undefined;
      studentMeta = st ? toCamel(st) : null;
    } else if (user.role === "faculty") {
      const fc = db
        .prepare("SELECT * FROM faculty WHERE user_id = ? LIMIT 1")
        .get(user.id as number) as Row | undefined;
      facultyMeta = fc ? toCamel(fc) : null;
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        department: user.department,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        studentMeta,
        facultyMeta,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
