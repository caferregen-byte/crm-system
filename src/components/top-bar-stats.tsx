"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Stats = { todayCalls: number; todayTasks: number };

export function TopBarStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 12_000);
        const res = await fetch("/api/stats", { signal: ctrl.signal });
        clearTimeout(t);
        if (res.ok) {
          const data = (await res.json()) as Stats;
          setStats(data);
        }
      } catch {
        // ignore
      }
    }
    fetchStats();
    const t = setInterval(fetchStats, 60_000);
    return () => clearInterval(t);
  }, []);

  if (!stats) return null;

  return (
    <div className="hidden lg:flex items-center gap-3 bg-[var(--crm-surface-low,#eff4f8)] px-4 py-1.5 rounded-full border border-black/[0.07] dark:border-white/[0.06]">
      <Link
        href="/"
        className="flex items-center gap-1.5 transition-colors hover:text-[var(--foreground)]"
      >
        <span className="material-symbols-outlined text-[16px] text-[var(--apple-blue)]">
          call
        </span>
        <span className="text-xs font-medium text-[var(--muted)]">
          {stats.todayCalls} arama
        </span>
      </Link>
      <div className="w-px h-3 bg-black/10 dark:bg-white/10" />
      <Link
        href="/leads?filter=due"
        className="flex items-center gap-1.5 transition-colors hover:text-[var(--foreground)]"
      >
        <span className="material-symbols-outlined text-[16px] text-[var(--apple-orange)]">
          task_alt
        </span>
        <span className="text-xs font-medium text-[var(--muted)]">
          {stats.todayTasks} görev
        </span>
      </Link>
    </div>
  );
}
