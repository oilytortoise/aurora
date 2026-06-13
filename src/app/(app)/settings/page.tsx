"use client";

import { toast } from "sonner";
import { Lock, Unlock, ShieldCheck, RefreshCw, Landmark, Database, Loader2, TrendingUp, CheckCircle2, XCircle } from "lucide-react";
import { useAccounts, useInvestments, useRecompute, useSettings } from "@/hooks/use-aurora";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { Button } from "@/components/ui/button";
import { ImportDialog } from "@/components/transactions/import-dialog";

export default function SettingsPage() {
  const { data: settings } = useSettings();
  const { data: accounts } = useAccounts();
  const { data: investments } = useInvestments();
  const recompute = useRecompute();
  const locked = settings?.authConfigured;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <GlassCard sheen className="p-5">
        <CardHeading
          title="Private & on-device"
          subtitle="Your financial data lives in a local SQLite file — nothing is sent to the cloud."
          icon={<ShieldCheck className="size-4 text-aurora-emerald" />}
        />
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <Metric label="Accounts" value={String(accounts?.length ?? 0)} />
          <Metric label="Currency" value={settings?.settings?.base_currency ?? "NZD"} />
          <Metric
            label="Security"
            value={locked ? "Locked" : "Open"}
            icon={locked ? <Lock className="size-3" /> : <Unlock className="size-3" />}
          />
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <CardHeading title="Bank connections" subtitle="How Aurora gets your transactions" icon={<Landmark className="size-4" />} />
        <div className="mt-4 space-y-3">
          <Row title="ANZ & Revolut — CSV import" desc="Drop a statement export. Duplicates are detected automatically.">
            <ImportDialog
              trigger={
                <Button size="sm" variant="outline" className="border-white/15">
                  Import CSV
                </Button>
              }
            />
          </Row>
          <Row title="Akahu live sync" desc="Auto-update ANZ via NZ open banking (OAuth). Coming soon.">
            <Button size="sm" variant="outline" className="border-white/10 text-muted-foreground" disabled>
              Coming soon
            </Button>
          </Row>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <CardHeading title="Investments" subtitle="Your portfolio is read from the stock-tracker app (Sharesies has no public API)" icon={<TrendingUp className="size-4" />} />
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {investments?.available ? (
              <CheckCircle2 className="size-5 shrink-0 text-aurora-emerald" />
            ) : (
              <XCircle className="size-5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-medium text-foreground">
                {investments?.available ? "Connected" : "Not found"}
              </div>
              <div className="truncate font-mono text-[11px] text-muted-foreground">
                {investments?.source}
              </div>
            </div>
          </div>
          {investments?.available && (
            <div className="shrink-0 text-right">
              <div className="font-mono text-sm text-aurora-emerald">
                {(investments.totalValue / 100).toLocaleString("en-NZ", { style: "currency", currency: "NZD", maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] text-muted-foreground">as of {investments.asOf}</div>
            </div>
          )}
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <CardHeading title="Intelligence" subtitle="Re-run categorization, recurring + anomaly detection, snapshots" icon={<Database className="size-4" />} />
        <div className="mt-4">
          <Button
            size="sm"
            variant="outline"
            className="gap-2 border-white/15"
            disabled={recompute.isPending}
            onClick={() =>
              recompute.mutate(undefined, {
                onSuccess: () => toast.success("Recomputed"),
              })
            }
          >
            {recompute.isPending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Recompute now
          </Button>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <CardHeading title="Security" subtitle="Lock Aurora behind a password" icon={<Lock className="size-4" />} />
        <p className="mt-3 text-sm text-muted-foreground">
          {locked
            ? "A password is set. Aurora requires login on each new session."
            : "Aurora is currently unlocked (open mode). To require a password, run "}
          {!locked && <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-aurora-cyan">npm run set-password</code>}
          {!locked && " in the project, then restart."}
        </p>
      </GlassCard>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/[0.03] py-3">
      <div className="flex items-center justify-center gap-1.5 font-mono text-lg font-semibold text-foreground">
        {icon}
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{title}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      {children}
    </div>
  );
}
