import { Suspense } from "react";
import Link from "next/link";
import { runPrisma } from "@/lib/safe-prisma";
import { fetchDashboardCounts } from "@/lib/dashboard-counts";
import { fetchPrioritiesPayload } from "@/lib/priorities-data";
import { DbConnectionProblem } from "@/components/db-connection-problem";
import { NotificationTrigger } from "@/components/notification-trigger";
import { NotificationPrompt } from "@/components/notification-prompt";
import { PriorityList } from "@/components/priority-list";
import { NowFocusHero } from "@/components/now-focus-hero";
import { CommandCenterStrip } from "@/components/command-center-strip";

export const dynamic = "force-dynamic";

function HomeLoading() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--apple-border)] border-t-[var(--apple-blue)]"
        aria-hidden
      />
      <p className="text-[13px] text-[var(--muted)]">Yükleniyor…</p>
    </div>
  );
}

const kpiIcons: Record<string, string> = {
  Toplam: "groups",
  Takip: "pending_actions",
  Sarı: "warning",
  Yeşil: "check_circle",
  "Intent 70+": "local_fire_department",
  Blacklist: "block",
};

const kpiColors: Record<string, string> = {
  Toplam: "text-[var(--apple-blue)]",
  Takip: "text-[var(--apple-orange)]",
  Sarı: "text-[var(--apple-orange)]",
  Yeşil: "text-[var(--apple-green)]",
  "Intent 70+": "text-[var(--apple-green)]",
  Blacklist: "text-[var(--apple-red)]",
};

async function HomeContent() {
  const bundle = await runPrisma(() =>
    Promise.all([fetchDashboardCounts(), fetchPrioritiesPayload()])
  );

  if (!bundle.ok) {
    return <DbConnectionProblem detail={bundle.message} />;
  }

  const [countsTuple, prioritiesInitial] = bundle.data;
  const [
    total,
    incomplete,
    complete,
    dueCount,
    blacklisted,
    hot,
    newCount,
    dueToday,
    overdueFollowUps,
  ] = countsTuple;

  const kpis = [
    { title: "Toplam", value: total, href: "/leads" },
    { title: "Takip", value: dueCount, href: "/leads?filter=due" },
    { title: "Sarı", value: incomplete, href: "/leads?completeness=INCOMPLETE" },
    { title: "Yeşil", value: complete, href: "/leads?completeness=COMPLETE" },
    { title: "Intent 70+", value: hot, href: "/leads" },
    { title: "Blacklist", value: blacklisted, href: "/leads" },
  ];

  return (
    <div className="space-y-10">
      <NotificationTrigger dueCount={dueCount} />

      {/* Başlık */}
      <header className="space-y-2">
        <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-[var(--foreground)]">
          Komuta merkezi
        </h1>
        <p className="text-[var(--muted)] text-lg font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--apple-green)] animate-pulse" />
          {newCount > 0
            ? `${newCount} yeni lead`
            : dueCount > 0
              ? `${dueCount} takip bekliyor`
              : "Öncelik listen aşağıda"}
        </p>
      </header>

      {/* Command Center Strip */}
      <CommandCenterStrip dueToday={dueToday} overdue={overdueFollowUps} />

      {/* Bento Grid: Now Focus Hero + KPI Kartlar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Now Focus Hero — sol büyük kart */}
        <div className="lg:col-span-8">
          <NowFocusHero />
        </div>

        {/* KPI Kartlar — sağ 2×3 */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-3">
          {kpis.map(({ title, value, href }) => (
            <Link
              key={title}
              href={href}
              className="glass border border-black/[0.07] dark:border-white/5 rounded-2xl p-4 space-y-3 dark:glass bg-[var(--apple-surface)] hover:bg-black/[0.03] transition-all active:scale-[0.97]"
            >
              {kpiIcons[title] ? (
                <span className={`material-symbols-outlined text-[22px] ${kpiColors[title] ?? "text-[var(--apple-blue)]"}`}>
                  {kpiIcons[title]}
                </span>
              ) : (
                <div className={`w-2 h-2 rounded-full ${
                  title === "Sarı"
                    ? "bg-[var(--apple-orange)] shadow-[0_0_8px_var(--apple-orange)]"
                    : "bg-[var(--apple-green)] shadow-[0_0_8px_var(--apple-green)]"
                }`} />
              )}
              <div>
                <span className="block text-2xl font-black text-[var(--foreground)] tabular-nums">
                  {value}
                </span>
                <span className="block text-[10px] font-bold text-[var(--muted)] uppercase tracking-widest leading-tight mt-0.5">
                  {title}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Alt Grid: Öncelik Listesi + Hızlı İstatistikler */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Öncelik Listesi — sol 2/3 */}
        <div className="lg:col-span-2">
          <PriorityList initialData={prioritiesInitial} />
        </div>

        {/* Hızlı İstatistikler — sağ 1/3 */}
        <div className="space-y-4">
          <div className="glass border border-black/[0.07] dark:border-white/5 rounded-3xl p-6 dark:glass bg-[var(--apple-surface)]">
            <h3 className="font-bold text-[var(--foreground)] text-lg mb-6 tracking-tight">
              Hızlı İstatistikler
            </h3>
            <div className="space-y-5">
              {/* Hedef doluluk */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-widest">
                    HEDEFE ULAŞIM
                  </span>
                  <span className="text-[11px] font-bold text-[var(--apple-blue)]">
                    {total > 0 ? Math.round((complete / total) * 100) : 0}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--crm-surface-highest,var(--apple-border))]/40 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)]"
                    style={{ width: `${total > 0 ? Math.round((complete / total) * 100) : 0}%` }}
                  />
                </div>
              </div>

              {/* İstatistik satırları */}
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="bg-[var(--apple-green)]/10 p-2 rounded-lg">
                    <span className="material-symbols-outlined text-[20px] text-[var(--apple-green)]">
                      trending_up
                    </span>
                  </div>
                  <div>
                    <span className="block text-sm font-bold text-[var(--foreground)]">
                      {hot} Sıcak Lead
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      Intent skoru 70+
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-[var(--apple-orange)]/10 p-2 rounded-lg">
                    <span className="material-symbols-outlined text-[20px] text-[var(--apple-orange)]">
                      timer
                    </span>
                  </div>
                  <div>
                    <span className="block text-sm font-bold text-[var(--foreground)]">
                      {overdueFollowUps} Geciken
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      Takip tarihi geçmiş
                    </span>
                  </div>
                </div>
              </div>

              {/* Hızlı linkler */}
              <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.06] flex flex-wrap gap-2">
                <Link
                  href="/leads/new"
                  className="text-[var(--apple-blue)] text-xs font-bold hover:underline"
                >
                  + Yeni lead
                </Link>
                <span className="text-[var(--apple-border)]">·</span>
                <Link
                  href="/pipeline"
                  className="text-xs text-[var(--muted)] font-medium hover:text-[var(--foreground)]"
                >
                  Pipeline
                </Link>
                <span className="text-[var(--apple-border)]">·</span>
                <Link
                  href="/leads"
                  className="text-xs text-[var(--muted)] font-medium hover:text-[var(--foreground)]"
                >
                  Tüm leadler
                </Link>
              </div>
            </div>
          </div>

          {dueCount > 0 && (
            <NotificationPrompt dueCount={dueCount} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomeContent />
    </Suspense>
  );
}
