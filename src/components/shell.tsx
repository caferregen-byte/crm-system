"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NewLeadToast } from "./new-lead-toast";
import { ThemeToggle } from "./theme-toggle";
import { TopBarStats } from "./top-bar-stats";

const navLinks = [
  { href: "/", label: "Panel" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/leads", label: "Leadler" },
  { href: "/leads/new", label: "Ekle" },
  { href: "/wufoo", label: "Wufoo" },
];

const mobileNavLinks = [
  { href: "/", label: "Panel", icon: "dashboard" },
  { href: "/pipeline", label: "Pipeline", icon: "view_kanban" },
  { href: "/leads", label: "Leadler", icon: "group" },
  { href: "/wufoo", label: "Wufoo", icon: "terminal" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/leads/new") return pathname === "/leads/new";
    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-full bg-[var(--background)] text-[var(--foreground)]">
      {/* Top Nav */}
      <nav
        className="fixed top-0 w-full z-50 border-b border-black/[0.06] dark:border-white/[0.06] backdrop-blur-xl bg-white/70 dark:bg-[rgba(19,19,21,0.7)]"
      >
        <div className="flex justify-between items-center max-w-7xl mx-auto px-6 md:px-8 py-4">
          {/* Sol: Logo + Navigasyon */}
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="text-[17px] font-bold tracking-tighter text-[var(--foreground)] transition hover:opacity-70"
            >
              SatışMakinesi
            </Link>
            <div className="hidden md:flex gap-1 font-medium text-sm">
              {navLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`px-4 py-1.5 rounded-full transition-all duration-200 ${
                    isActive(href)
                      ? "text-[var(--apple-blue)] bg-[var(--apple-blue)]/10"
                      : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* Sağ: İstatistikler + Dark Mode */}
          <div className="flex items-center gap-4">
            <TopBarStats />
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Ana içerik */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 pt-24 pb-28 md:pb-16 min-h-screen">
        {children}
      </main>

      {/* Mobil alt navigasyon */}
      <div className="md:hidden fixed bottom-0 w-full z-50 border-t border-white/5 backdrop-blur-xl dark:glass px-6 py-3 bg-[var(--background)]/80">
        <div className="flex justify-around items-center max-w-sm mx-auto">
          {mobileNavLinks.slice(0, 2).map(({ href, label, icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 transition-colors ${
                isActive(href) ? "text-[var(--apple-blue)]" : "text-[var(--muted)]"
              }`}
            >
              <span
                className="material-symbols-outlined text-[24px]"
                style={
                  isActive(href)
                    ? { fontVariationSettings: "'FILL' 1" }
                    : {}
                }
              >
                {icon}
              </span>
              <span className="text-[10px] font-bold">{label}</span>
            </Link>
          ))}

          {/* Ortadaki ekle butonu */}
          <div className="relative -top-5">
            <Link
              href="/leads/new"
              className="flex items-center justify-center bg-[var(--apple-blue)] p-4 rounded-full shadow-lg shadow-[var(--apple-blue)]/30 transition active:scale-95"
            >
              <span className="material-symbols-outlined text-[28px] font-bold text-white">
                add
              </span>
            </Link>
          </div>

          {mobileNavLinks.slice(2).map(({ href, label, icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 transition-colors ${
                isActive(href) ? "text-[var(--apple-blue)]" : "text-[var(--muted)]"
              }`}
            >
              <span
                className="material-symbols-outlined text-[24px]"
                style={
                  isActive(href)
                    ? { fontVariationSettings: "'FILL' 1" }
                    : {}
                }
              >
                {icon}
              </span>
              <span className="text-[10px] font-bold">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      <NewLeadToast />
    </div>
  );
}
