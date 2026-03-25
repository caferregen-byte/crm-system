import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { runPrisma } from "@/lib/safe-prisma";
import { DbConnectionProblem } from "@/components/db-connection-problem";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ completeness?: string; q?: string; filter?: string }>;
};

function extractWufooExtras(raw: string | null): {
  meslek?: string;
  butce?: string;
  ciro?: string;
} {
  if (!raw) return {};
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }

  const get = (k: string): string | undefined => {
    const v = payload[k];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  };

  // Form sırası: Field1=Cinsiyet, Field2=Adı, Field3=Soyadı, Field4=Email,
  // Field5=Tel, Field6=Ülke, Field7=Meslek, Field13=Ciro, Field16=Bütçe seçimi
  const meslek = get("Field7");

  let butce: string | undefined;
  let ciro: string | undefined;

  for (const v of Object.values(payload)) {
    if (typeof v !== "string" || !v.trim()) continue;
    const t = v.trim();
    if (!butce && /^(3000|6000|9000)\s*Euro$/i.test(t)) {
      butce = t.replace(/\s*Euro$/i, "€");
    }
    if (!ciro && /^Aylık/.test(t)) {
      // "Aylık 3.000€ ile 10.000€ arasında" → "3-10K€"
      ciro = t
        .replace(/^Aylık\s*/, "")
        .replace(/ 'dan daha az/i, " altı")
        .replace(/ 'den daha fazla/i, "+")
        .replace(/ ile .+ arasında/i, "+");
    }
  }

  return { meslek, butce, ciro };
}

function sicaklikBadge(score: number | null) {
  if (score == null) return null;
  if (score >= 70)
    return (
      <span className="inline-flex items-center rounded-full bg-[var(--apple-green)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--apple-green)]">
        Sıcak
      </span>
    );
  if (score >= 40)
    return (
      <span className="inline-flex items-center rounded-full bg-[var(--apple-orange)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--apple-orange)]">
        Orta
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--apple-red)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--apple-red)]">
      Soğuk
    </span>
  );
}

export default async function LeadsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const completeness = sp.completeness;
  const q = sp.q?.trim();
  const filter = sp.filter;
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const where: Prisma.LeadWhereInput = {};
  if (filter === "due") {
    where.nextFollowUpAt = { lte: now };
    where.isBlacklisted = false;
  }
  if (filter === "today") {
    where.isBlacklisted = false;
    where.nextFollowUpAt = { gte: startOfToday, lt: endOfToday };
  }
  if (filter === "overdue") {
    where.isBlacklisted = false;
    where.nextFollowUpAt = { not: null, lt: startOfToday };
  }
  if (completeness === "INCOMPLETE" || completeness === "COMPLETE") {
    where.completeness = completeness;
  }
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
    ];
  }

  const leadsResult = await runPrisma(() =>
    prisma.lead.findMany({
      where,
      orderBy:
        filter === "due" || filter === "overdue" || filter === "today"
          ? { nextFollowUpAt: "asc" }
          : { createdAt: "desc" },
      take: 200,
      include: {
        callLogs: {
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
    })
  );

  if (!leadsResult.ok) {
    return <DbConnectionProblem detail={leadsResult.message} />;
  }
  const leads = leadsResult.data;

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-apple-heading text-[var(--foreground)]">Leadler</h1>
        <div className="flex items-center gap-4 text-[13px] text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--apple-green)]" />
            Tam başvuru
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--apple-orange)]" />
            Eksik başvuru
          </span>
        </div>
      </header>

      <form className="flex flex-wrap items-center gap-2" action="/leads" method="get">
        <div className="relative min-w-[min(100%,16rem)] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Ara…"
            className="w-full rounded-full border border-[var(--apple-border)] bg-[var(--apple-surface)] py-2.5 pl-10 pr-4 text-[15px] outline-none transition focus:ring-2 focus:ring-[var(--apple-ring)]"
          />
        </div>
        <select
          name="filter"
          defaultValue={filter ?? ""}
          className="rounded-full border border-[var(--apple-border)] bg-[var(--apple-surface)] px-4 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-[var(--apple-ring)]"
        >
          <option value="">Tümü</option>
          <option value="due">Takip (bugüne kadar)</option>
          <option value="today">Bugün yapılacaklar</option>
          <option value="overdue">Geciken</option>
        </select>
        <select
          name="completeness"
          defaultValue={completeness ?? ""}
          className="rounded-full border border-[var(--apple-border)] bg-[var(--apple-surface)] px-4 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-[var(--apple-ring)]"
        >
          <option value="">Form</option>
          <option value="INCOMPLETE">Eksik</option>
          <option value="COMPLETE">Tam</option>
        </select>
        <button type="submit" className="btn-apple-primary">
          Uygula
        </button>
      </form>

      <div className="apple-card apple-card--flush overflow-hidden">
        <table className="w-full min-w-[860px] text-left text-[14px]">
          <thead className="border-b border-[var(--apple-border)]">
            <tr>
              <th className="w-8 px-4 py-3" />
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                İsim
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Meslek
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Bütçe
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Sıcaklık
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                AI Özet
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Son görüşme
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                Sonraki adım
              </th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => {
              const extras = extractWufooExtras(l.rawWufooPayload ?? null);
              return (
                <tr
                  key={l.id}
                  className="group border-b border-[var(--apple-border)]/60 transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  {/* Dot */}
                  <td className="px-4 py-3.5">
                    <span
                      className={`block h-2.5 w-2.5 rounded-full ${
                        l.completeness === "COMPLETE"
                          ? "bg-[var(--apple-green)]"
                          : "bg-[var(--apple-orange)]"
                      }`}
                      title={l.completeness === "COMPLETE" ? "Tam başvuru" : "Eksik başvuru"}
                    />
                  </td>

                  {/* İsim */}
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/leads/${l.id}`}
                      className="block font-medium text-[var(--foreground)] hover:underline"
                    >
                      {l.name ?? l.email ?? l.phone ?? "İsimsiz"}
                    </Link>
                    {l.email && l.name && l.name !== l.email && (
                      <span className="mt-0.5 block text-[11px] text-[var(--muted)]">
                        {l.email}
                      </span>
                    )}
                  </td>

                  {/* Meslek */}
                  <td className="max-w-[160px] px-4 py-3.5">
                    {extras.meslek ? (
                      <span
                        className="block truncate text-[var(--foreground)]"
                        title={extras.meslek}
                      >
                        {extras.meslek}
                      </span>
                    ) : (
                      <span className="text-[var(--muted)]">—</span>
                    )}
                  </td>

                  {/* Bütçe */}
                  <td className="px-4 py-3.5">
                    {extras.butce ? (
                      <span className="font-medium text-[var(--foreground)]">{extras.butce}</span>
                    ) : (
                      <span className="text-[var(--muted)]">—</span>
                    )}
                    {extras.ciro && (
                      <span className="mt-0.5 block text-[11px] text-[var(--muted)]">
                        Ciro: {extras.ciro}
                      </span>
                    )}
                  </td>

                  {/* Sıcaklık */}
                  <td className="px-4 py-3.5">
                    {sicaklikBadge(l.intentScore)}
                  </td>

                  {/* AI Özet */}
                  <td className="max-w-[220px] px-4 py-3.5">
                    {l.aiSummary ? (
                      <span
                        className="block line-clamp-2 text-[12px] text-[var(--muted)]"
                        title={l.aiSummary}
                      >
                        {l.aiSummary}
                      </span>
                    ) : (
                      <span className="text-[12px] text-[var(--muted)]">—</span>
                    )}
                  </td>

                  {/* Son görüşme */}
                  <td className="px-4 py-3.5 text-[12px] text-[var(--muted)]">
                    {l.callLogs[0] ? (
                      <span>
                        {new Date(l.callLogs[0].createdAt).toLocaleString("tr-TR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    ) : l.lastContactAt ? (
                      new Date(l.lastContactAt).toLocaleString("tr-TR", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* Sonraki adım */}
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/leads/${l.id}`}
                      className="inline-flex items-center gap-0.5 hover:text-[var(--apple-blue)]"
                    >
                      {l.nextFollowUpAt ? (
                        <span
                          className={
                            new Date(l.nextFollowUpAt) < startOfToday
                              ? "text-[12px] font-semibold text-[var(--apple-red)]"
                              : "text-[12px] text-[var(--foreground)]"
                          }
                        >
                          {new Date(l.nextFollowUpAt).toLocaleString("tr-TR", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      ) : (
                        <span className="text-[12px] text-[var(--muted)]">—</span>
                      )}
                      <ChevronRight className="h-4 w-4 opacity-0 transition group-hover:opacity-60" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {leads.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-[var(--muted)]">Liste boş</p>
            <p className="mt-2 text-[13px] text-[var(--muted)]">
              <Link href="/leads/new" className="text-[var(--apple-blue)] hover:underline">
                Lead ekle
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
