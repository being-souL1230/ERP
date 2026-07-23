import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const emailParam = url.searchParams.get("email");
  const roleParam = url.searchParams.get("role");

  if (!emailParam && !roleParam) {
    return NextResponse.json({ user: null });
  }

  let targetUser: Row | null = null;

  if (emailParam) {
    const raw = db
      .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
      .get(emailParam.toLowerCase()) as Row | undefined;
    if (raw) targetUser = toCamel(raw);
  }

  if (!targetUser && roleParam) {
    const defaultEmail =
      roleParam === "admin"
        ? "director@vscms.edu"
        : roleParam === "faculty"
        ? "e.rostova@vscms.edu"
        : "aarav.r@vscms.edu";
    const raw = db
      .prepare("SELECT * FROM users WHERE email = ? LIMIT 1")
      .get(defaultEmail) as Row | undefined;
    if (raw) targetUser = toCamel(raw);
  }

  if (!targetUser) return NextResponse.json({ user: null });

  let studentMeta = null;
  let facultyMeta = null;

  if (targetUser.role === "student") {
    const st = db
      .prepare("SELECT * FROM students WHERE user_id = ? LIMIT 1")
      .get(targetUser.id as number) as Row | undefined;
    studentMeta = st ? toCamel(st) : null;
  } else if (targetUser.role === "faculty") {
    const fc = db
      .prepare("SELECT * FROM faculty WHERE user_id = ? LIMIT 1")
      .get(targetUser.id as number) as Row | undefined;
    facultyMeta = fc ? toCamel(fc) : null;
  }

  return NextResponse.json({
    user: {
      id: targetUser.id,
      fullName: targetUser.fullName,
      email: targetUser.email,
      role: targetUser.role,
      department: targetUser.department,
      avatarUrl: targetUser.avatarUrl,
      phone: targetUser.phone,
      studentMeta,
      facultyMeta,
    },
  });
}
