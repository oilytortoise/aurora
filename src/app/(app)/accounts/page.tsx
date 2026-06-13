"use client";

import { ArrowDownRight, ArrowUpRight, CreditCard, Landmark, PiggyBank, Wallet, Plus, Pencil } from "lucide-react";
import { useAccounts, useNetWorth } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { NetWorthLine } from "@/components/charts/networth-line";
import { NeonStat } from "@/components/holo/neon-stat";
import { Sparkline } from "@/components/holo/sparkline";
import { Button } from "@/components/ui/button";
import { AccountDialog } from "@/components/accounts/account-dialog";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";

const TYPE_META: Record<string, { color: string; label: string; icon: typeof Wallet }> = {
  checking: { color: "#22d3ee", label: "Everyday", icon: Wallet },
  savings: { color: "#34d399", label: "Savings", icon: PiggyBank },
  credit: { color: "#ec4899", label: "Credit", icon: CreditCard },
  investment: { color: "#a78bfa", label: "Investment", icon: Landmark },
  cash: { color: "#fbbf24", label: "Cash", icon: Wallet },
};

export default function AccountsPage() {
  const { data: accounts, isLoading } = useAccounts();
  const { data: nw } = useNetWorth();
  if (isLoading || !accounts || !nw) return <PageLoader />;

  const assets = nw.composition.filter((c) => c.value > 0).reduce((s, c) => s + c.value, 0);
  const liabilities = nw.composition.filter((c) => c.value < 0).reduce((s, c) => s + c.value, 0);

  return (
    <div className="space-y-5">
      <GlassCard sheen className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Net worth
            </div>
            <NeonStat tone="violet" className="mt-1 block text-3xl">
              {formatCurrency(nw.current, { whole: true })}
            </NeonStat>
            <div
              className={cn(
                "mt-1 flex items-center gap-1 text-sm",
                nw.change >= 0 ? "text-aurora-emerald" : "text-aurora-red",
              )}
            >
              {nw.change >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              {formatCurrency(nw.change, { signed: true, whole: true })} ({formatPercent(nw.changePct, 0)}) all time
            </div>
          </div>
          <div className="flex gap-6 text-sm">
            <div>
              <div className="text-xs text-muted-foreground">Assets</div>
              <div className="font-mono text-aurora-emerald">{formatCurrency(assets, { whole: true })}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Liabilities</div>
              <div className="font-mono text-aurora-pink">{formatCurrency(liabilities, { whole: true })}</div>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <NetWorthLine data={nw.series} />
        </div>
      </GlassCard>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Accounts
          </span>
          <AccountDialog
            trigger={
              <Button size="sm" variant="outline" className="gap-1.5 border-white/15">
                <Plus className="size-3.5" /> Add account
              </Button>
            }
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {accounts.map((a) => {
            const meta = TYPE_META[a.type] ?? TYPE_META.checking;
            const Icon = meta.icon;
            const negative = a.balance < 0;
            return (
              <GlassCard key={a.id} className="relative overflow-hidden p-4">
                <div
                  className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full opacity-20 blur-2xl"
                  style={{ background: a.color ?? meta.color }}
                />
                <div className="flex items-center justify-between">
                  <span
                    className="grid size-9 place-items-center rounded-lg"
                    style={{ background: `${a.color ?? meta.color}1f`, color: a.color ?? meta.color }}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {a.institution}
                    </span>
                    <AccountDialog
                      account={a}
                      trigger={
                        <button className="text-muted-foreground transition-colors hover:text-foreground">
                          <Pencil className="size-3.5" />
                        </button>
                      }
                    />
                  </div>
                </div>
                <div className="mt-3 truncate text-sm text-foreground/80">{a.name}</div>
                <div
                  className={cn(
                    "mt-0.5 font-mono text-xl font-semibold",
                    negative ? "text-aurora-pink" : "text-foreground",
                  )}
                >
                  {formatCurrency(a.balance, { whole: true })}
                </div>
                <div className="mt-2">
                  <Sparkline data={a.sparkline} color={a.color ?? meta.color} width={200} height={32} className="w-full" />
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>

      <GlassCard className="p-5">
        <CardHeading title="Composition" subtitle="Balance by account" />
        <div className="mt-4 space-y-3">
          {nw.composition.map((c) => {
            const maxAbs = Math.max(...nw.composition.map((x) => Math.abs(x.value)), 1);
            const negative = c.value < 0;
            return (
              <div key={c.name} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm text-foreground/80">{c.name}</span>
                <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(Math.abs(c.value) / maxAbs) * 100}%`,
                      background: negative ? "#ec4899" : c.color,
                      boxShadow: `0 0 8px ${negative ? "#ec4899" : c.color}99`,
                    }}
                  />
                </div>
                <span
                  className={cn(
                    "w-24 shrink-0 text-right font-mono text-sm",
                    negative ? "text-aurora-pink" : "text-foreground",
                  )}
                >
                  {formatCurrency(c.value, { whole: true })}
                </span>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}
