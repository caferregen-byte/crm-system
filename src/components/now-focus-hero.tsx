"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { PriorityBucket } from "@/lib/next-action";
import { labelForPriorityBucket } from "@/lib/next-action";

type Lead = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  stage: string;
  intentScore: number | null;
};

type Priorities = Record<PriorityBucket, Lead[] | undefined>;

const ORDER: PriorityBucket[] = [
  "newLeads",
  "zoomToday",
  "followUp",
  "waiting",
  "greens",
  "zoomThisWeek",
  "unreachables",
  "yellows",
  "recallables",
];

function pickTop(p: Priorities | null): { lead: Lead; bucket: PriorityBucket } | null {
  if (!p) return null;
  for (const bucket of ORDER) {
    const list = p[bucket];
    if (list && list.length > 0) return { lead: list[0], bucket };
  }
  return null;
}

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const letters =
    parts.length >= 2
      ? (parts[0][0] ?? "") + (parts[parts.length - 1][0] ?? "")
      : name.slice(0, 2);
  return (
    <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-2xl bg-gradient-to-br from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)]">
      {letters.toUpperCase()}
    </div>
  );
}

export function NowFocusHero() {
  const [data, setData] = useState<Priorities | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/priorities");
        if (res.ok) setData((await res.json()) as Priorities);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const top = pickTop(data);

  if (loading) {
    return (
      <div className="glass border border-white/5 rounded-3xl p-8 min-h-[220px] flex items-center justify-center dark:glass bg-[var(--apple-surface)]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--apple-border)] border-t-[var(--apple-blue)]" />
      </div>
    );
  }

  if (!top) {
    return (
      <div className="glass border border-white/5 rounded-3xl p-8 text-center dark:glass bg-[var(--apple-surface)]">
        <p className="text-[15px] text-[var(--muted)]">
          Şu an öncelikli kuyruk boş.
        </p>
        <Link href="/leads/new" className="btn-apple-primary mt-5 inline-flex">
          Yeni lead ekle
        </Link>
      </div>
    );
  }

  const { lead, bucket } = top;
  const name = lead.name ?? lead.email ?? lead.phone ?? "İsimsiz";
  const label = labelForPriorityBucket(bucket);
  const hot = lead.intentScore != null && lead.intentScore >= 70;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/5 p-8 group dark:glass bg-[var(--apple-surface)]">
      {/* Parlama efekti */}
      <div
        className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full blur-[100px] transition-all group-hover:opacity-[0.25] opacity-[0.15]"
        style={{ background: hot ? "var(--apple-blue)" : "var(--apple-blue)" }}
      />

      <div className="relative z-10 flex flex-col h-full">
        {/* Başlık */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h2 className="text-[11px] font-bold text-[var(--apple-blue)] uppercase tracking-[0.2em] mb-1">
              STRATEJİK ÖNERİ
            </h2>
            <p className="text-xl font-bold text-[var(--foreground)] tracking-tight">
              Şu an kime odaklanmalısın?
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[var(--apple-green)]/10 text-[var(--apple-green)] px-4 py-2 rounded-full text-xs font-bold border border-[var(--apple-green)]/20">
            <span className="w-2 h-2 rounded-full bg-[var(--apple-green)] animate-pulse" />
            {label}
          </div>
        </div>

        {/* Lead bilgisi + Buton */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <Initials name={name} />
            <div>
              <h3 className="text-2xl font-black text-[var(--foreground)] tracking-tighter">
                {name}
              </h3>
              <div className="flex flex-wrap gap-2 mt-2">
                {lead.intentScore != null && (
                  <span className="bg-[var(--crm-surface-highest,var(--apple-border))]/50 px-3 py-1 rounded-lg text-xs font-bold text-[var(--muted)]">
                    Skor: {lead.intentScore}
                  </span>
                )}
                {hot && (
                  <span className="bg-[var(--apple-green)]/15 text-[var(--apple-green)] px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      bolt
                    </span>
                    Yüksek Intent
                  </span>
                )}
              </div>
              {lead.phone && (
                <p className="mt-1 text-sm text-[var(--muted)]">{lead.phone}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            {lead.phone && (
              <a
                href={`tel:${lead.phone}`}
                className="flex items-center justify-center gap-2 bg-white dark:bg-[var(--foreground)] text-[var(--background)] px-7 py-3.5 rounded-2xl font-black tracking-tight hover:bg-[var(--apple-blue)] hover:text-white transition-all active:scale-95 shadow-xl"
              >
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  call
                </span>
                ŞİMDİ ARA
              </a>
            )}
            <Link
              href={`/leads/${lead.id}`}
              className="flex items-center justify-center gap-2 bg-[var(--crm-surface-high,var(--apple-border))]/30 border border-white/10 text-[var(--foreground)] px-6 py-3.5 rounded-2xl font-semibold hover:bg-white/10 transition-all active:scale-95"
            >
              Kaydı aç
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
