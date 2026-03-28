"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

type Lead = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  completeness: string;
  stage: string;
  callCount: number;
  unreachableCount: number;
  intentScore: number | null;
  isBlacklisted: boolean;
  nextFollowUpAt: Date | string | null;
  lastContactAt: Date | string | null;
  zoomScheduledAt: Date | string | null;
};

type Column = { stage: string; title: string; color: string };

function fmtShort(d: Date | string | null | undefined) {
  if (d == null) return "—";
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleString("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function columnDotColor(stage: string): string {
  const s = stage.toUpperCase();
  if (s === "BLACKLIST") return "bg-[var(--apple-red)]";
  if (s === "INCOMPLETE") return "bg-[var(--apple-orange)]";
  if (s === "COMPLETE" || s === "QUALIFIED" || s === "ZOOM_DONE" || s === "WON")
    return "bg-[var(--apple-green)]";
  return "bg-[var(--apple-blue)]";
}

export function PipelineKanban({
  columns,
  leadsByStage,
}: {
  columns: Column[];
  leadsByStage: Record<string, Lead[]>;
}) {
  const router = useRouter();

  async function moveToStage(leadId: string, newStage: string) {
    const res = await fetch(`/api/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stage: newStage,
        stageNote: "Pipeline sürükleme",
      }),
    });
    if (res.ok) router.refresh();
  }

  function handleDrop(e: React.DragEvent, targetStage: string) {
    e.preventDefault();
    const leadId = e.dataTransfer.getData("leadId");
    if (!leadId) return;
    const currentStage = e.dataTransfer.getData("currentStage");
    if (currentStage === targetStage) return;
    void moveToStage(leadId, targetStage);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  return (
    <div className="flex gap-6 overflow-x-auto pb-6 -mx-4 px-4 [scrollbar-width:thin] [scrollbar-color:var(--apple-border)_transparent]">
      {columns.map((col) => {
        const leads = leadsByStage[col.stage] ?? [];
        const isBlacklistCol = col.stage.toUpperCase() === "BLACKLIST";

        return (
          <div
            key={col.stage}
            className="flex-shrink-0 w-80 snap-start"
            onDrop={(e) => handleDrop(e, col.stage === "INCOMPLETE" ? "NEW_LEAD" : col.stage)}
            onDragOver={handleDragOver}
          >
            {/* Column header */}
            <div className="mb-4 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${columnDotColor(col.stage)}`} />
                <h3 className="text-[11px] font-black uppercase tracking-[0.15em] text-[var(--foreground)]">
                  {col.title}
                </h3>
              </div>
              <span className="text-[10px] font-bold text-[var(--muted)] bg-[var(--crm-surface-highest,#353437)] px-2 py-0.5 rounded-full tabular-nums">
                {leads.length}
              </span>
            </div>

            {/* Cards */}
            <ul className="space-y-3">
              {leads.map((lead) => {
                const isHot = lead.intentScore != null && lead.intentScore >= 70;
                const isCold = lead.intentScore != null && lead.intentScore < 40;

                return (
                  <li
                    key={lead.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("leadId", lead.id);
                      e.dataTransfer.setData("currentStage", col.stage);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className={`group relative glass border border-black/[0.07] dark:border-white/5 rounded-2xl p-5 cursor-grab active:cursor-grabbing transition-all ${
                      isBlacklistCol
                        ? "opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500"
                        : isHot
                          ? "border-[var(--apple-orange)]/20 shadow-[0_0_20px_rgba(255,184,104,0.2)] hover:shadow-[0_0_20px_rgba(255,184,104,0.15)]"
                          : isCold
                            ? "opacity-80"
                            : ""
                    }`}
                  >
                    {/* Card header row */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isHot && (
                          <span className="bg-[var(--apple-orange)]/15 text-[var(--apple-orange)] text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full">
                            HOT
                          </span>
                        )}
                        {!isHot && (
                          <span className={`text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full ${
                            lead.completeness === "COMPLETE"
                              ? "bg-[var(--apple-green)]/10 text-[var(--apple-green)]"
                              : "bg-[var(--apple-orange)]/10 text-[var(--apple-orange)]"
                          }`}>
                            {lead.completeness === "COMPLETE" ? "TAM" : "EKSİK"}
                          </span>
                        )}
                      </div>
                      <span className="material-symbols-outlined text-[var(--muted)] text-[18px] select-none">
                        drag_indicator
                      </span>
                    </div>

                    <Link
                      href={`/leads/${lead.id}`}
                      className="block"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <p className="text-[var(--foreground)] font-bold text-lg mb-1 leading-tight truncate">
                        {lead.name ?? lead.email ?? lead.phone ?? "İsimsiz"}
                      </p>
                      <div className="space-y-0.5 text-[var(--muted)] text-xs">
                        <p>
                          Intent{" "}
                          <span
                            className={
                              lead.intentScore != null && lead.intentScore >= 70
                                ? "font-semibold text-[var(--apple-green)]"
                                : lead.intentScore != null && lead.intentScore >= 40
                                  ? "font-semibold text-[var(--apple-orange)]"
                                  : "font-semibold text-[var(--apple-red)]"
                            }
                          >
                            {lead.intentScore ?? "—"}
                          </span>
                          {" · "}
                          {lead.callCount} ar.
                          {lead.unreachableCount > 0 ? ` · ${lead.unreachableCount} ulaş.` : ""}
                        </p>
                        <p>Son: {fmtShort(lead.lastContactAt)}</p>
                        <p>
                          Sonraki:{" "}
                          <span
                            className={
                              lead.nextFollowUpAt &&
                              new Date(lead.nextFollowUpAt) < new Date()
                                ? "font-medium text-[var(--apple-red)]"
                                : ""
                            }
                          >
                            {fmtShort(lead.nextFollowUpAt)}
                          </span>
                        </p>
                      </div>
                    </Link>

                    {/* Action row — hover visible */}
                    <div className="mt-3 flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {lead.phone && (
                        <a
                          href={`tel:${lead.phone}`}
                          className="w-8 h-8 rounded-full bg-[var(--crm-surface-highest,#353437)]/60 flex items-center justify-center text-[var(--apple-blue)] hover:bg-[var(--apple-blue)]/20 transition-all"
                          title="Ara"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="material-symbols-outlined text-[16px]">call</span>
                        </a>
                      )}
                      <Link
                        href={`/leads/${lead.id}`}
                        className="w-8 h-8 rounded-full bg-[var(--crm-surface-highest,#353437)]/60 flex items-center justify-center text-[var(--apple-blue)] hover:bg-[var(--apple-blue)]/20 transition-all"
                        title="Detay"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Empty column placeholder */}
            {leads.length === 0 && (
              <div className="border border-dashed border-[var(--apple-border)] rounded-2xl min-h-[120px] flex items-center justify-center text-[var(--muted)] text-xs italic">
                Kart yok
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
