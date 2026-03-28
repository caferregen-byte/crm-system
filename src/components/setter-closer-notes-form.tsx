"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SetterCloserNotesForm({
  leadId,
  setterNote,
  closerNote,
}: {
  leadId: string;
  setterNote: string | null;
  closerNote: string | null;
}) {
  const router = useRouter();
  const [setter, setSetter] = useState(setterNote ?? "");
  const [closer, setCloser] = useState(closerNote ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ setterNote: setter, closerNote: closer }),
      });
      if (res.ok) router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Setter Notes */}
      <div className="bg-[var(--crm-surface-low,#eff4f8)] rounded-[2rem] p-6 border border-black/[0.07] dark:border-white/5">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-[var(--apple-orange)]">person_search</span>
          <span className="text-xs font-black tracking-widest text-[var(--muted)] uppercase">Setter Notları</span>
        </div>
        <textarea
          className="w-full bg-[var(--crm-surface-highest,#353437)]/40 border-none rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]/50 min-h-[100px] p-3 focus:outline-none focus:ring-1 focus:ring-[var(--apple-blue)]/40 resize-none"
          placeholder="Görüşme notlarını buraya yazın..."
          rows={3}
          value={setter}
          onChange={(e) => setSetter(e.target.value)}
        />
      </div>

      {/* Closer Notes */}
      <div className="bg-[var(--crm-surface-low,#eff4f8)] rounded-[2rem] p-6 border border-black/[0.07] dark:border-white/5">
        <div className="flex items-center gap-2 mb-4">
          <span className="material-symbols-outlined text-[var(--apple-green)]">handshake</span>
          <span className="text-xs font-black tracking-widest text-[var(--muted)] uppercase">Closer Notları</span>
        </div>
        <textarea
          className="w-full bg-[var(--crm-surface-highest,#353437)]/40 border-none rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted)]/50 min-h-[100px] p-3 focus:outline-none focus:ring-1 focus:ring-[var(--apple-green)]/40 resize-none"
          placeholder="Satış kapama detayları..."
          rows={3}
          value={closer}
          onChange={(e) => setCloser(e.target.value)}
        />
      </div>

      <button
        type="button"
        onClick={() => void save()}
        disabled={saving}
        className="w-full py-3 bg-[var(--apple-blue)]/10 text-[var(--apple-blue)] rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-[var(--apple-blue)]/20 transition-all disabled:opacity-60"
      >
        {saving ? "Kaydediliyor…" : "Notları Kaydet"}
      </button>
    </div>
  );
}
