import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET() {
  ensureSeedData();
  try {
    const list = db
      .prepare("SELECT * FROM announcements ORDER BY id DESC")
      .all() as Row[];
    return NextResponse.json({ announcements: toCamelAll(list) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, content, category, authorName, targetRole } = body;

    const result = db
      .prepare(
        `INSERT INTO announcements (title, content, category, author_name, target_role, date)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        content,
        category || "academic",
        authorName || "Office of the Dean",
        targetRole || "all",
        "Just now"
      );

    const created = toCamel(
      db
        .prepare("SELECT * FROM announcements WHERE id = ?")
        .get(result.lastInsertRowid) as Row
    );

    return NextResponse.json({ announcement: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

    db.prepare("DELETE FROM announcements WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
