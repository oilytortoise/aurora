"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";
import { Logo } from "./logo";

export function SidebarNavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
              active
                ? "bg-white/[0.06] text-foreground"
                : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground",
            )}
          >
            {active && (
              <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-aurora-cyan shadow-[0_0_10px_2px_rgba(34,211,238,0.7)]" />
            )}
            <Icon
              className={cn(
                "size-[18px] shrink-0 transition-colors",
                active ? "text-aurora-cyan" : "text-muted-foreground group-hover:text-foreground",
              )}
            />
            <span className={cn(active && "font-medium")}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 p-3 md:block">
      <div className="glass-strong flex h-full flex-col rounded-2xl p-3.5">
        <div className="px-1.5 pb-2 pt-1">
          <Logo />
        </div>
        <div className="mt-5 flex-1">
          <SidebarNavList />
        </div>
        <div className="mt-auto rounded-xl border border-white/5 bg-white/[0.02] p-3">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-aurora-emerald shadow-[0_0_8px_2px_rgba(52,211,153,0.7)] animate-pulse-glow" />
            Local · private · on-device
          </div>
        </div>
      </div>
    </aside>
  );
}
