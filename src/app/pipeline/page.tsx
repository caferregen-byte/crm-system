import Link from "next/link";
import { prisma } from "@/lib/db";
import { runPrisma } from "@/lib/safe-prisma";
import { DbConnectionProblem } from "@/components/db-connection-problem";
import { PipelineKanban } from "@/components/pipeline-kanban";
import { PipelineStage } from "@/lib/crm-constants";

export const dynamic = "force-dynamic";

const COLUMNS: { stage: string; title: string; color: string }[] = [
  { stage: PipelineStage.NEW_LEAD, title: "Yeni", color: "neutral" },
  { stage: "INCOMPLETE", title: "Yarım", color: "neutral" },
  { stage: PipelineStage.REVIEWING, title: "İnceleme", color: "neutral" },
  { stage: PipelineStage.CONTACT_ATTEMPT, title: "Arandı", color: "neutral" },
  { stage: PipelineStage.QUALIFICATION_CALL, title: "Kalifikasyon", color: "neutral" },
  { stage: PipelineStage.QUALIFIED, title: "Kalifiye", color: "neutral" },
  { stage: PipelineStage.ZOOM_SCHEDULED, title: "Zoom", color: "neutral" },
  { stage: PipelineStage.ZOOM_DONE, title: "Zoom bitti", color: "neutral" },
  { stage: PipelineStage.FOLLOW_UP, title: "Takip", color: "neutral" },
  { stage: PipelineStage.UNQUALIFIED, title: "Uygun değil", color: "neutral" },
  { stage: PipelineStage.BLACKLIST, title: "Blacklist", color: "neutral" },
];

export default async function PipelinePage() {
  const leadsRes = await runPrisma(() =>
    prisma.lead.findMany({
      where: {},
      orderBy: [{ stage: "asc" }, { createdAt: "desc" }],
    })
  );

  if (!leadsRes.ok) {
    return <DbConnectionProblem detail={leadsRes.message} />;
  }
  const leads = leadsRes.data;

  const byStage: Record<string, typeof leads> = {};
  for (const col of COLUMNS) {
    byStage[col.stage] = [];
  }
  for (const lead of leads) {
    let stage = lead.stage;
    if (lead.completeness === "INCOMPLETE" && lead.stage === PipelineStage.NEW_LEAD) {
      stage = "INCOMPLETE";
    }
    if (byStage[stage]) {
      byStage[stage].push(lead);
    } else {
      byStage[PipelineStage.NEW_LEAD] ??= [];
      byStage[PipelineStage.NEW_LEAD].push(lead);
    }
  }

  return (
    <div className="space-y-10">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-[var(--foreground)] mb-2">Pipeline</h1>
          <p className="text-[var(--muted)] max-w-xl">
            Satış sürecindeki leadlerinizi takip edin. Kartları sürükleyerek durumlarını güncelleyebilirsiniz.{" "}
            <span className="text-[var(--apple-green)] font-medium">Yeşil</span> yüksek ilgi,{" "}
            <span className="text-[var(--apple-orange)] font-medium">Sarı</span> eksik veri.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/leads" className="flex items-center gap-2 px-6 py-3 bg-[var(--crm-surface-high,#2a2a2c)] text-[var(--foreground)] rounded-xl font-semibold text-sm hover:bg-[var(--crm-surface-highest,#353437)] transition-all">
            <span className="material-symbols-outlined text-[18px]">filter_list</span>
            Filtrele
          </Link>
          <Link href="/leads/new" className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)] text-white rounded-xl font-semibold text-sm shadow-[0_4px_20px_rgba(170,199,255,0.2)] active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Yeni Lead
          </Link>
        </div>
      </header>

      <PipelineKanban columns={COLUMNS} leadsByStage={byStage} />

      {/* Background decoration */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[var(--apple-blue)]/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[var(--apple-green)]/5 blur-[120px]" />
      </div>
    </div>
  );
}
