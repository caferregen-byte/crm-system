import Link from "next/link";

type Props = {
  dueToday: number;
  overdue: number;
};

export function CommandCenterStrip({ dueToday, overdue }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {/* Bugün yapılacaklar */}
      <Link
        href="/leads?filter=today"
        className="flex items-center justify-between p-6 rounded-2xl transition-transform active:scale-[0.98] shadow-lg group
          bg-gradient-to-r from-[var(--apple-blue)] to-[var(--crm-primary-container,#3e90ff)]
          dark:shadow-[var(--apple-blue)]/10"
      >
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-xl">
            <span className="material-symbols-outlined text-white font-bold">
              calendar_today
            </span>
          </div>
          <div className="text-left">
            <span className="block text-[11px] font-bold uppercase tracking-widest text-white/70">
              AKSİYON GEREKLİ
            </span>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Bugün yapılacaklar
            </span>
            <span className="block text-2xl font-black text-white tabular-nums">
              {dueToday}
            </span>
          </div>
        </div>
        <span className="material-symbols-outlined text-3xl text-white/80 group-hover:translate-x-1 transition-transform">
          chevron_right
        </span>
      </Link>

      {/* Geciken takipler */}
      <Link
        href="/leads?filter=overdue"
        className={`flex items-center justify-between p-6 rounded-2xl transition-transform active:scale-[0.98] shadow-lg group ${
          overdue > 0
            ? "bg-[var(--apple-red)] dark:shadow-[var(--apple-red)]/10"
            : "bg-[var(--apple-surface)] border border-[var(--apple-border)]"
        }`}
      >
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl ${overdue > 0 ? "bg-white/20" : "bg-[var(--apple-red)]/10"}`}>
            <span className={`material-symbols-outlined font-bold ${overdue > 0 ? "text-white" : "text-[var(--apple-red)]"}`}>
              notification_important
            </span>
          </div>
          <div className="text-left">
            <span className={`block text-[11px] font-bold uppercase tracking-widest ${overdue > 0 ? "text-white/70" : "text-[var(--muted)]"}`}>
              KRİTİK GECİKME
            </span>
            <span className={`text-lg font-extrabold tracking-tight ${overdue > 0 ? "text-white" : "text-[var(--foreground)]"}`}>
              Geciken Takipler
            </span>
            <span className={`block text-2xl font-black tabular-nums ${overdue > 0 ? "text-white" : "text-[var(--foreground)]"}`}>
              {overdue}
            </span>
          </div>
        </div>
        <span className={`material-symbols-outlined text-3xl group-hover:translate-x-1 transition-transform ${overdue > 0 ? "text-white/80" : "text-[var(--muted)]"}`}>
          chevron_right
        </span>
      </Link>
    </div>
  );
}
