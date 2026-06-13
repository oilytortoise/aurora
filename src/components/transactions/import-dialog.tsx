"use client";

import { useRef, useState } from "react";
import { Upload, FileUp, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useAccounts, useImportCommit, useImportPreview, type ImportPreview } from "@/hooks/use-aurora";
import { CSV_SOURCES } from "@/lib/sources/registry";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function ImportDialog({ trigger }: { trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { data: accounts } = useAccounts();
  const preview = useImportPreview();
  const commit = useImportCommit();
  const fileRef = useRef<HTMLInputElement>(null);

  const [accountId, setAccountId] = useState<number | null>(null);
  const [source, setSource] = useState<string>("anz_csv");
  const [csvText, setCsvText] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [report, setReport] = useState<ImportPreview | null>(null);
  const [dragging, setDragging] = useState(false);

  function reset() {
    setCsvText("");
    setFileName("");
    setReport(null);
  }

  async function handleFile(file: File) {
    const acc = accountId ?? accounts?.[0]?.id ?? null;
    if (!acc) {
      toast.error("Add an account first");
      return;
    }
    setAccountId(acc);
    const text = await file.text();
    setCsvText(text);
    setFileName(file.name);
    const r = await preview.mutateAsync({ source, accountId: acc, csvText: text });
    setReport(r);
    if (r.error) toast.error(r.error);
  }

  async function doCommit() {
    if (!accountId || !csvText) return;
    await commit.mutateAsync({ source, accountId, csvText, fileName });
    toast.success(`Imported ${report?.newCount ?? 0} transactions`, {
      description: report?.duplicateCount
        ? `${report.duplicateCount} duplicates skipped`
        : undefined,
    });
    reset();
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            size="sm"
            className="gap-2 border border-aurora-cyan/30 bg-aurora-cyan/10 text-aurora-cyan hover:bg-aurora-cyan/20 hover:text-aurora-cyan"
          >
            <Upload className="size-4" />
            <span className="hidden sm:inline">Import</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="glass-strong max-w-lg border-white/10">
        <DialogHeader>
          <DialogTitle>Import transactions</DialogTitle>
          <DialogDescription>
            Drop a CSV exported from your bank. Duplicates are detected automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Account</label>
            <Select
              value={accountId ? String(accountId) : ""}
              onValueChange={(v) => {
                const id = Number(v);
                setAccountId(id);
                const acc = accounts?.find((a) => a.id === id);
                if (acc && CSV_SOURCES.some((s) => s.source === acc.source)) setSource(acc.source);
              }}
            >
              <SelectTrigger className="bg-white/[0.03]">
                <SelectValue placeholder="Choose account" />
              </SelectTrigger>
              <SelectContent>
                {accounts?.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Format</label>
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="bg-white/[0.03]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CSV_SOURCES.map((s) => (
                  <SelectItem key={s.source} value={s.source}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
            dragging
              ? "border-aurora-cyan/60 bg-aurora-cyan/5"
              : "border-white/15 bg-white/[0.02] hover:border-white/25",
          )}
        >
          {preview.isPending ? (
            <Loader2 className="size-6 animate-spin text-aurora-cyan" />
          ) : (
            <FileUp className="size-6 text-aurora-violet" />
          )}
          <div className="text-sm text-foreground/80">
            {fileName || "Drop CSV here or click to browse"}
          </div>
          <div className="text-xs text-muted-foreground">ANZ, Revolut or Dosh export</div>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />

        {report && !report.error && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="Parsed" value={String(report.parsedCount)} />
              <Stat label="New" value={String(report.newCount)} tone="emerald" />
              <Stat label="Duplicate" value={String(report.duplicateCount)} tone="amber" />
            </div>
            {report.dateFrom && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {report.dateFrom} → {report.dateTo}
                </span>
                <span>
                  <span className="text-aurora-emerald">+{formatCurrency(report.totalIn ?? 0, { whole: true })}</span>{" "}
                  <span className="text-aurora-red">−{formatCurrency(report.totalOut ?? 0, { whole: true })}</span>
                </span>
              </div>
            )}
            <div className="max-h-40 space-y-1 overflow-y-auto">
              {report.sample.map((s, i) => (
                <div key={i} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-foreground/70">{s.merchant || s.description}</span>
                  <span
                    className={cn(
                      "shrink-0 font-mono",
                      s.amount < 0 ? "text-aurora-red" : "text-aurora-emerald",
                    )}
                  >
                    {formatCurrency(s.amount, { signed: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {report?.error && (
          <div className="flex items-center gap-2 rounded-xl border border-aurora-amber/30 bg-aurora-amber/5 p-3 text-xs text-aurora-amber">
            <AlertTriangle className="size-4 shrink-0" />
            {report.error}
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={doCommit}
            disabled={!report || !!report.error || report.newCount === 0 || commit.isPending}
            className="gap-2 bg-aurora-cyan/15 text-aurora-cyan hover:bg-aurora-cyan/25"
          >
            {commit.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
            Import {report?.newCount ? `${report.newCount} ` : ""}transactions
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "emerald" | "amber" }) {
  return (
    <div className="rounded-lg bg-white/[0.03] py-2">
      <div
        className={cn(
          "font-mono text-lg font-semibold",
          tone === "emerald" && "text-aurora-emerald",
          tone === "amber" && "text-aurora-amber",
        )}
      >
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}
