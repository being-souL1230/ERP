import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET(request: Request) {
  ensureSeedData();
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const domain = url.searchParams.get("domain");

  try {
    let all = db
      .prepare("SELECT * FROM projects ORDER BY id DESC")
      .all() as Row[];

    if (status && status !== "all") {
      all = all.filter((p) => p.status === status);
    }
    if (domain && domain !== "all") {
      all = all.filter((p) => p.domain === domain);
    }

    return NextResponse.json({ projects: toCamelAll(all) });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      description,
      domain,
      mentorName,
      leadStudentName,
      teamMembers,
    } = body;

    const result = db
      .prepare(
        `INSERT INTO projects
           (title, description, domain, mentor_name, lead_student_name,
            team_members, status, completion_percentage)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        title,
        description,
        domain || "General",
        mentorName || "TBA",
        leadStudentName || "TBA",
        teamMembers || "",
        "ideation",
        0
      );

    const created = toCamel(
      db
        .prepare("SELECT * FROM projects WHERE id = ?")
        .get(result.lastInsertRowid) as Row
    );

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, title, description, status, completionPercentage, githubUrl, demoUrl } = body;

    db.prepare(
      `UPDATE projects
       SET title = ?, description = ?, status = ?,
           completion_percentage = ?, github_url = ?, demo_url = ?
       WHERE id = ?`
    ).run(
      title,
      description,
      status,
      Number(completionPercentage),
      githubUrl || null,
      demoUrl || null,
      Number(id)
    );

    const updated = toCamel(
      db.prepare("SELECT * FROM projects WHERE id = ?").get(Number(id)) as Row
    );

    return NextResponse.json({ project: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

    db.prepare("DELETE FROM projects WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
