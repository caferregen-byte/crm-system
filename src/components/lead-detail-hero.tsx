import Link from "next/link";
import { humanizeUnderscores } from "@/lib/strings";
import { intentBand } from "@/lib/sales-heuristics";

type Lead = {
  name: string | null;
  email: string | null;
  phone: string | null;
  source: string;
  stage: string | null;
  completeness: string;
  idealClient: boolean;
  isBlacklisted: boolean;
  blacklistReason: string | null;
  intentScore: number | null;
  callCount: number;
  unreachableCount: number;
  qualificationScore: number | null;
};

export function LeadDetailHero({
  lead,
  leadId,
}: {
  lead: Lead;
  leadId: string;
}) {
  const title = lead.name ?? lead.email ?? lead.phone ?? "İsimsiz lead";
  const ib = intentBand(lead.intentScore);

  // Keep humanizeUnderscores usage to avoid unused import warning
  void humanizeUnderscores;

  return (
    <section className="glass border border-white/5 rounded-[2rem] p-8 relative overflow-hidden dark:glass bg-[var(--apple-surface)]">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--apple-blue)]/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
        {/* Left: Avatar + Info */}
        <div className="flex items-center gap-6">
          {/* Initials Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)] flex items-center justify-center shadow-lg shrink-0">
            <span className="text-3xl font-black text-white">
              {title.slice(0, 2).toUpperCase()}
            </span>
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-[var(--foreground)] mb-2">{title}</h1>
            <div className="flex flex-wrap gap-3">
              {/* Hot badge */}
              {ib.tone === "hot" && (
                <span className="bg-[var(--apple-green)]/10 text-[var(--apple-green)] text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full border border-[var(--apple-green)]/20">
                  YÜKSEK İLGİ
                </span>
              )}
              {lead.isBlacklisted && (
                <span className="bg-[var(--apple-red)]/10 text-[var(--apple-red)] text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full border border-[var(--apple-red)]/20">
                  BLACKLIST
                </span>
              )}
              {lead.email && (
                <span className="text-[var(--muted)] text-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">mail</span>
                  {lead.email}
                </span>
              )}
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="text-[var(--apple-blue)] text-sm flex items-center gap-1 hover:underline">
                  <span className="material-symbols-outlined text-[16px]">call</span>
                  {lead.phone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Intent Score Ring */}
        {lead.intentScore != null && (
          <div className="flex flex-col items-center shrink-0">
            <div className="text-[10px] font-black tracking-[0.2em] text-[var(--muted)] uppercase mb-2">Intent Score</div>
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="40" fill="transparent" stroke="var(--apple-border)" strokeWidth="8" />
                <circle
                  cx="48" cy="48" r="40" fill="transparent"
                  stroke={ib.tone === "hot" ? "var(--apple-green)" : ib.tone === "warm" ? "var(--apple-orange)" : "var(--apple-red)"}
                  strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - lead.intentScore / 100)}`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xl font-black text-[var(--foreground)]">{lead.intentScore}</span>
            </div>
          </div>
        )}
      </div>

      {/* Stats section */}
      <div className="mt-8 bg-[var(--crm-surface-high,#e4e9ed)]/40 rounded-2xl p-6 border border-black/[0.07] dark:border-white/5">
        <div className="flex items-center gap-2 mb-3 text-[var(--apple-blue)]">
          <span className="material-symbols-outlined text-lg" style={{fontVariationSettings: "'FILL' 1"}}>auto_awesome</span>
          <span className="text-xs font-bold tracking-widest uppercase">AI Özeti</span>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="text-center sm:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">Arama</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-[var(--foreground)]">{lead.callCount}</p>
          </div>
          <div className="text-center sm:text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">Ulaşamadı</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-[var(--apple-orange)]">{lead.unreachableCount}</p>
          </div>
          {lead.qualificationScore != null && (
            <div className="text-center sm:text-left">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">Kalifikasyon</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-[var(--foreground)]">{lead.qualificationScore}</p>
            </div>
          )}
        </div>
      </div>

      {/* Action buttons */}
      {!lead.isBlacklisted && (
        <div className="mt-6 flex flex-wrap gap-3">
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="flex items-center justify-center gap-2 bg-gradient-to-r from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)] text-white font-extrabold py-4 px-8 rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-[var(--apple-blue)]/20">
              <span className="material-symbols-outlined" style={{fontVariationSettings: "'FILL' 1"}}>call</span>
              ŞİMDİ ARA
            </a>
          )}
          <Link href={`/leads/${leadId}/quali`} className="flex items-center gap-2 bg-[var(--crm-surface-highest,#dee3e7)] text-[var(--foreground)] font-bold py-4 px-6 rounded-2xl border border-black/[0.07] dark:border-white/5 hover:bg-[var(--crm-surface-high,#e4e9ed)] transition-all">
            <span className="material-symbols-outlined text-[18px]">assignment</span>
            Kalifikasyon akışı
          </Link>
        </div>
      )}
    </section>
  );
}
