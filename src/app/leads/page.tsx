import Link from "next/link";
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
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-[var(--foreground)] mb-2">Lead Portföyü</h1>
          <p className="text-[var(--muted)] font-medium">Pipeline akışındaki güncel müşteri adayları</p>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-6 bg-[var(--crm-surface-low,#eff4f8)] px-6 py-3 rounded-2xl border border-black/[0.07] dark:border-white/[0.06]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--apple-green)] shadow-[0_0_8px_rgba(71,226,102,0.4)]" />
            <span className="text-xs font-bold tracking-widest text-[var(--muted)] uppercase">70+ Sıcak</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--apple-orange)] shadow-[0_0_8px_rgba(255,184,104,0.4)]" />
            <span className="text-xs font-bold tracking-widest text-[var(--muted)] uppercase">40-70 Orta</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--apple-red)] shadow-[0_0_8px_rgba(255,180,171,0.4)]" />
            <span className="text-xs font-bold tracking-widest text-[var(--muted)] uppercase">&lt;40 Soğuk</span>
          </div>
        </div>
      </header>

      <section className="mb-8">
        <form className="glass border border-transparent rounded-[2rem] p-4 flex flex-col lg:flex-row items-center gap-4 dark:glass bg-[var(--apple-surface)]" action="/leads" method="get">
          <div className="relative flex-grow w-full">
            <span className="material-symbols-outlined absolute left-5 top-1/2 -translate-y-1/2 text-[var(--muted)] text-[22px]">search</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Lead ismi, email veya iş alanı ara..."
              className="w-full bg-[var(--crm-surface-highest,#353437)]/50 border-none rounded-full py-4 pl-14 pr-6 text-[var(--foreground)] placeholder:text-[var(--muted)] focus:ring-2 focus:ring-[var(--apple-blue)]/20 transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-3 w-full lg:w-auto flex-wrap">
            <div className="relative">
              <select name="filter" defaultValue={filter ?? ""} className="appearance-none bg-[var(--crm-surface-highest,#353437)]/50 border-none rounded-full py-4 px-6 pr-10 text-[var(--muted)] font-medium focus:ring-2 focus:ring-[var(--apple-blue)]/20 cursor-pointer outline-none">
                <option value="">Takip: Tümü</option>
                <option value="due">Bugüne kadar</option>
                <option value="today">Bugün</option>
                <option value="overdue">Geciken</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--muted)] text-[20px]">expand_more</span>
            </div>
            <div className="relative">
              <select name="completeness" defaultValue={completeness ?? ""} className="appearance-none bg-[var(--crm-surface-highest,#353437)]/50 border-none rounded-full py-4 px-6 pr-10 text-[var(--muted)] font-medium focus:ring-2 focus:ring-[var(--apple-blue)]/20 cursor-pointer outline-none">
                <option value="">Form: Tümü</option>
                <option value="INCOMPLETE">Sarı / Eksik</option>
                <option value="COMPLETE">Yeşil / Tam</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--muted)] text-[20px]">expand_more</span>
            </div>
            <button type="submit" className="bg-gradient-to-r from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)] text-white font-bold px-8 py-4 rounded-full shadow-lg shadow-[var(--apple-blue)]/10 active:scale-95 transition-transform">
              Uygula
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-y-2 min-w-[900px]">
          <thead>
            <tr className="text-[var(--muted)] text-[11px] font-black uppercase tracking-[0.2em] text-left">
              <th className="px-5 py-2">Durum</th>
              <th className="px-5 py-2">Müşteri Adayı</th>
              <th className="px-5 py-2">İş Alanı</th>
              <th className="px-5 py-2">Bütçe &amp; Gelir</th>
              <th className="px-5 py-2">Sıcaklık</th>
              <th className="px-5 py-2">AI Özeti</th>
              <th className="px-5 py-2">Son İletişim</th>
              <th className="px-5 py-2">Sıradaki Adım</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {leads.map((l) => {
              const extras = extractWufooExtras(l.rawWufooPayload ?? null);
              const score = l.intentScore;
              const isOverdue = l.nextFollowUpAt && new Date(l.nextFollowUpAt) < startOfToday;
              return (
                <tr key={l.id} className="group hover:bg-[var(--crm-surface-low,#1b1b1d)] transition-all cursor-pointer">
                  {/* Durum dot */}
                  <td className="px-5 py-5 rounded-l-2xl">
                    <span className={`w-3 h-3 block rounded-full ${
                      l.completeness === "COMPLETE"
                        ? "bg-[var(--apple-green)] shadow-[0_0_12px_rgba(71,226,102,0.6)]"
                        : "bg-[var(--apple-orange)] shadow-[0_0_12px_rgba(255,184,104,0.6)]"
                    }`} />
                  </td>
                  {/* İsim */}
                  <td className="px-5 py-5">
                    <Link href={`/leads/${l.id}`} className="block">
                      <div className="font-bold text-[var(--foreground)] text-base hover:text-[var(--apple-blue)] transition-colors">
                        {l.name ?? l.email ?? l.phone ?? "İsimsiz"}
                      </div>
                      {l.email && l.name && (
                        <div className="text-[var(--muted)] text-xs mt-0.5">{l.email}</div>
                      )}
                    </Link>
                  </td>
                  {/* Meslek */}
                  <td className="px-5 py-5">
                    <span className="text-[var(--foreground)] font-medium">
                      {extras.meslek ?? <span className="text-[var(--muted)]">—</span>}
                    </span>
                  </td>
                  {/* Bütçe */}
                  <td className="px-5 py-5">
                    {extras.butce ? (
                      <div>
                        <div className="font-bold text-[var(--foreground)]">{extras.butce}</div>
                        {extras.ciro && <div className="text-[var(--apple-green)] text-[10px] font-black tracking-tighter uppercase">{extras.ciro}</div>}
                      </div>
                    ) : (
                      <span className="text-[var(--muted)]">—</span>
                    )}
                  </td>
                  {/* Sıcaklık — with progress bar */}
                  <td className="px-5 py-5">
                    {score != null ? (
                      <div className="flex flex-col gap-1.5 w-24">
                        <div className={`flex justify-between items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          score >= 70
                            ? "bg-[var(--apple-green)]/10 text-[var(--apple-green)]"
                            : score >= 40
                              ? "bg-[var(--apple-orange)]/10 text-[var(--apple-orange)]"
                              : "bg-[var(--apple-red)]/10 text-[var(--apple-red)]"
                        }`}>
                          <span>{score >= 70 ? "Sıcak" : score >= 40 ? "Orta" : "Soğuk"}</span>
                          <span>{score}%</span>
                        </div>
                        <div className="h-1 w-full bg-[var(--crm-surface-highest,#353437)] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${score >= 70 ? "bg-[var(--apple-green)]" : score >= 40 ? "bg-[var(--apple-orange)]" : "bg-[var(--apple-red)]"}`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <span className="text-[var(--muted)] text-xs">—</span>
                    )}
                  </td>
                  {/* AI Özet */}
                  <td className="px-5 py-5 max-w-[220px]">
                    {l.aiSummary ? (
                      <p className="text-[var(--muted)] text-xs leading-relaxed line-clamp-2 italic" title={l.aiSummary}>
                        {l.aiSummary}
                      </p>
                    ) : (
                      <span className="text-[var(--muted)] text-xs">—</span>
                    )}
                  </td>
                  {/* Son görüşme */}
                  <td className="px-5 py-5">
                    <div className="text-[var(--muted)] text-xs whitespace-nowrap">
                      {l.callLogs[0]
                        ? new Date(l.callLogs[0].createdAt).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
                        : l.lastContactAt
                          ? new Date(l.lastContactAt).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
                          : "—"}
                    </div>
                  </td>
                  {/* Sonraki adım */}
                  <td className="px-5 py-5 rounded-r-2xl">
                    <Link href={`/leads/${l.id}`} className={`flex items-center gap-2 font-bold group-hover:translate-x-1 transition-transform ${isOverdue ? "text-[var(--apple-red)]" : "text-[var(--foreground)]"}`}>
                      {l.nextFollowUpAt ? (
                        <span className="flex items-center gap-1 text-xs">
                          {isOverdue && <span className="material-symbols-outlined text-sm">error</span>}
                          {new Date(l.nextFollowUpAt).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      ) : (
                        <span className="text-[var(--muted)] text-xs">—</span>
                      )}
                      <span className="material-symbols-outlined text-[16px] opacity-60">arrow_forward</span>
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
              <Link href="/leads/new" className="text-[var(--apple-blue)] hover:underline">Lead ekle</Link>
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
