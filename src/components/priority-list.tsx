"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PrioritiesPayload } from "@/lib/priorities-data";

type Lead = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  stage: string;
  completeness: string;
  callCount: number;
  unreachableCount: number;
  nextFollowUpAt: string | null;
  zoomScheduledAt: string | null;
  intentScore: number | null;
};

type Priorities = {
  newLeads: Lead[];
  zoomToday: Lead[];
  zoomThisWeek: Lead[];
  followUp: Lead[];
  waiting: Lead[];
  greens: Lead[];
  unreachables: Lead[];
  yellows: Lead[];
  recallables: Lead[];
};

const EMPTY_PRIORITIES: Priorities = {
  newLeads: [],
  zoomToday: [],
  zoomThisWeek: [],
  followUp: [],
  waiting: [],
  greens: [],
  unreachables: [],
  yellows: [],
  recallables: [],
};

const sections: {
  key: keyof Priorities;
  title: string;
  action: string;
  icon: string;
}[] = [
  { key: "newLeads", title: "Yeni", action: "Aç", icon: "person_add" },
  { key: "zoomToday", title: "Bugün Zoom", action: "Aç", icon: "videocam" },
  { key: "zoomThisWeek", title: "Bu hafta", action: "Aç", icon: "event" },
  { key: "followUp", title: "Zoom sonrası", action: "Aç", icon: "phone_forwarded" },
  { key: "waiting", title: "Bekleyen", action: "Aç", icon: "hourglass_empty" },
  { key: "greens", title: "Yeşil", action: "Aç", icon: "check_circle" },
  { key: "unreachables", title: "Ulaşılamayan", action: "Aç", icon: "phone_disabled" },
  { key: "yellows", title: "Sarı", action: "Aç", icon: "warning" },
  { key: "recallables", title: "Tekrar ara", action: "Aç", icon: "refresh" },
];

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const letters =
    parts.length >= 2
      ? (parts[0][0] ?? "") + (parts[parts.length - 1][0] ?? "")
      : name.slice(0, 2);
  return (
    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-black text-white shrink-0 bg-gradient-to-br from-[var(--apple-blue)]/80 to-[var(--crm-primary-container,#3e90ff)]/60">
      {letters.toUpperCase()}
    </div>
  );
}

function intentDot(score: number | null) {
  if (score == null) return "bg-[var(--apple-border)]";
  if (score >= 70) return "bg-[var(--apple-green)]";
  if (score >= 40) return "bg-[var(--apple-orange)]";
  return "bg-[var(--apple-red)]";
}

function LeadRow({ lead, action }: { lead: Lead; action: string }) {
  const name = lead.name ?? lead.email ?? lead.phone ?? "İsimsiz";
  return (
    <Link
      href={`/leads/${lead.id}`}
      className="flex items-center justify-between gap-4 p-4 rounded-xl transition-all hover:bg-white/[0.04] active:scale-[0.99] group"
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className="relative shrink-0">
          <Initials name={name} />
          <div
            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[var(--apple-surface)] ${intentDot(lead.intentScore)}`}
          />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-[var(--foreground)] truncate">{name}</p>
          {lead.intentScore != null && (
            <p className="text-xs text-[var(--muted)] flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-[13px]">insights</span>
              Skor: {lead.intentScore}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button className="bg-[var(--crm-surface-highest,var(--apple-border))]/40 p-2 rounded-xl hover:bg-[var(--apple-blue)]/20 hover:text-[var(--apple-blue)] transition-all">
          <span className="material-symbols-outlined text-[18px]">
            {action === "Aç" ? "phone_forwarded" : "chevron_right"}
          </span>
        </button>
      </div>
    </Link>
  );
}

function toPrioritiesShape(p: PrioritiesPayload): Priorities {
  const mapLead = (row: PrioritiesPayload["newLeads"][number]): Lead => ({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    stage: row.stage,
    completeness: row.completeness,
    callCount: row.callCount,
    unreachableCount: row.unreachableCount,
    nextFollowUpAt:
      row.nextFollowUpAt == null
        ? null
        : typeof row.nextFollowUpAt === "string"
          ? row.nextFollowUpAt
          : row.nextFollowUpAt.toISOString(),
    zoomScheduledAt:
      row.zoomScheduledAt == null
        ? null
        : typeof row.zoomScheduledAt === "string"
          ? row.zoomScheduledAt
          : row.zoomScheduledAt.toISOString(),
    intentScore: row.intentScore,
  });

  return {
    newLeads: p.newLeads.map(mapLead),
    zoomToday: p.zoomToday.map(mapLead),
    zoomThisWeek: p.zoomThisWeek.map(mapLead),
    followUp: p.followUp.map(mapLead),
    waiting: p.waiting.map(mapLead),
    greens: p.greens.map(mapLead),
    unreachables: p.unreachables.map(mapLead),
    yellows: p.yellows.map(mapLead),
    recallables: p.recallables.map(mapLead),
  };
}

export function PriorityList({ initialData }: { initialData?: PrioritiesPayload }) {
  const [data, setData] = useState<Priorities | null>(() =>
    initialData ? toPrioritiesShape(initialData) : null
  );
  const [loading, setLoading] = useState(!initialData);

  useEffect(() => {
    if (initialData) return;
    async function fetchPriorities() {
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 15_000);
        const res = await fetch("/api/priorities", { signal: ctrl.signal });
        clearTimeout(to);
        if (res.ok) {
          const json = (await res.json()) as PrioritiesPayload;
          setData(toPrioritiesShape(json));
        } else {
          setData(EMPTY_PRIORITIES);
        }
      } catch {
        setData(EMPTY_PRIORITIES);
      } finally {
        setLoading(false);
      }
    }
    void fetchPriorities();
  }, [initialData]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--apple-border)] border-t-[var(--apple-blue)]" />
        <p className="text-[13px] text-[var(--muted)]">Öncelikler yükleniyor…</p>
      </div>
    );
  }

  if (!data) return null;

  const allEmpty = sections.every(({ key }) => (data[key] ?? []).length === 0);
  if (allEmpty) return null;

  return (
    <section className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">
          Öncelikli Leadler
        </h2>
        <Link
          href="/leads"
          className="text-[var(--apple-blue)] text-sm font-bold hover:underline"
        >
          Tümünü Gör
        </Link>
      </div>
      <div className="space-y-4">
        {sections.map(({ key, title, action, icon }) => {
          const leads = data[key] ?? [];
          if (leads.length === 0) return null;

          return (
            <div
              key={key}
              className="glass border border-white/5 rounded-2xl overflow-hidden dark:glass bg-[var(--apple-surface)]"
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-[var(--apple-blue)]">
                    {icon}
                  </span>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">{title}</h3>
                </div>
                <span className="text-xs font-bold text-[var(--muted)] bg-[var(--crm-surface-highest,var(--apple-border))]/30 px-2 py-0.5 rounded-full">
                  {leads.length}
                </span>
              </div>
              <div className="divide-y divide-white/[0.04]">
                {leads.slice(0, 5).map((lead) => (
                  <LeadRow key={lead.id} lead={lead} action={action} />
                ))}
              </div>
              {leads.length > 5 && (
                <Link
                  href="/leads"
                  className="flex items-center justify-center gap-1 py-3 text-[13px] text-[var(--apple-blue)] hover:underline border-t border-white/[0.06]"
                >
                  +{leads.length - 5} daha
                  <span className="material-symbols-outlined text-[16px]">expand_more</span>
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
