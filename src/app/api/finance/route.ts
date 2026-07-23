import { NextResponse } from "next/server";
import { db } from "@/db";
import { toCamel, toCamelAll } from "@/db/utils";
import { ensureSeedData } from "@/lib/seed-data";

type Row = Record<string, unknown>;

export async function GET() {
  ensureSeedData();
  try {
    const records = toCamelAll(
      db
        .prepare("SELECT * FROM fee_records ORDER BY id DESC")
        .all() as Row[]
    );

    const totalDue = records.reduce(
      (acc, r) => acc + Number((r as Row).amountDue || 0),
      0
    );
    const totalPaid = records.reduce(
      (acc, r) => acc + Number((r as Row).amountPaid || 0),
      0
    );
    const outstanding = totalDue - totalPaid;

    return NextResponse.json({
      records,
      summary: {
        totalDue,
        totalPaid,
        outstanding,
        paidCount: records.filter((r) => (r as Row).status === "paid").length,
        partialCount: records.filter((r) => (r as Row).status === "partial").length,
        overdueCount: records.filter((r) => (r as Row).status === "overdue").length,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentId } = body;

    const rec = db
      .prepare("SELECT * FROM fee_records WHERE student_id = ? LIMIT 1")
      .get(Number(studentId)) as Row | undefined;

    if (!rec) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    const newPaid = Number(rec.amount_due);
    const today = new Date().toISOString().slice(0, 10);

    db.prepare(
      "UPDATE fee_records SET amount_paid = ?, status = ?, last_payment_date = ? WHERE id = ?"
    ).run(String(newPaid), "paid", today, rec.id);

    const updated = toCamel(
      db
        .prepare("SELECT * FROM fee_records WHERE id = ?")
        .get(rec.id) as Row
    );

    return NextResponse.json({ success: true, record: updated });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
