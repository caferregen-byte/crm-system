import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const ALLOWED_KEYS = [
  "WUFOO_API_KEY",
  "WUFOO_SUBDOMAIN",
  "WUFOO_FORM_HASH",
  "WUFOO_WEBHOOK_SECRET",
  "WUFOO_REQUIRED_FIELDS",
];

export async function GET() {
  const rows = await prisma.settings.findMany({
    where: { key: { in: ALLOWED_KEYS } },
  });

  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }

  for (const key of ALLOWED_KEYS) {
    if (!result[key] && process.env[key]) {
      result[key] = process.env[key]!;
    }
  }

  // API key'i maskele
  if (result.WUFOO_API_KEY && result.WUFOO_API_KEY.length > 6) {
    result.WUFOO_API_KEY = result.WUFOO_API_KEY.slice(0, 4) + "****";
  }

  return NextResponse.json({ ok: true, settings: result });
}

export async function POST(request: Request) {
  const body = (await request.json()) as Record<string, string>;

  for (const [key, value] of Object.entries(body)) {
    if (!ALLOWED_KEYS.includes(key)) continue;
    if (typeof value !== "string") continue;

    if (value.trim() === "") {
      await prisma.settings.deleteMany({ where: { key } });
    } else {
      await prisma.settings.upsert({
        where: { key },
        update: { value: value.trim() },
        create: { key, value: value.trim() },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
