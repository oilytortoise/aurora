"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AccountDTO } from "@/lib/finance/dto";
import {
  Dialog,
  DialogContent,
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, MoneyInput, ColorPicker } from "@/components/form/fields";
import { useDeleteAccount, useSaveAccount } from "@/hooks/use-aurora";
import { CSV_SOURCES } from "@/lib/sources/registry";

const TYPES = [
  { value: "checking", label: "Everyday / Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit", label: "Credit card" },
  { value: "investment", label: "Investment" },
  { value: "cash", label: "Cash" },
];

// Tagging the statement format lets the importer pre-select the right CSV parser.
const SOURCES = [
  { value: "manual", label: "Manual / Other" },
  ...CSV_SOURCES.map((s) => ({ value: s.source as string, label: s.label })),
];

export function AccountDialog({ account, trigger }: { account?: AccountDTO; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const save = useSaveAccount();
  const del = useDeleteAccount();

  const [name, setName] = useState(account?.name ?? "");
  const [institution, setInstitution] = useState(account?.institution ?? "");
  const [type, setType] = useState(account?.type ?? "checking");
  const [currency, setCurrency] = useState(account?.currency ?? "NZD");
  const [source, setSource] = useState(account?.source ?? "manual");
  const [color, setColor] = useState(account?.color ?? "#22d3ee");
  // credit balances are stored negative (owed); show the magnitude in the form
  const [balance, setBalance] = useState(Math.abs(account?.balance ?? 0));

  function submit() {
    if (!name.trim()) {
      toast.error("Give the account a name");
      return;
    }
    const signedBalance = type === "credit" ? -Math.abs(balance) : balance;
    save.mutate(
      {
        id: account?.id,
        name: name.trim(),
        institution: institution.trim() || "Manual",
        type,
        currency: currency.trim() || "NZD",
        source,
        color,
        currentBalance: signedBalance,
      },
      {
        onSuccess: () => {
          toast.success(account ? "Account updated" : "Account added");
          setOpen(false);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="glass-strong max-w-md border-white/10">
        <DialogHeader>
          <DialogTitle>{account ? "Edit account" : "Add account"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name">
              <Input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ANZ Everyday"
                className="border-white/10 bg-white/[0.03]"
              />
            </Field>
            <Field label="Institution">
              <Input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="ANZ"
                className="border-white/10 bg-white/[0.03]"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="border-white/10 bg-white/[0.03]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Currency">
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                maxLength={3}
                className="border-white/10 bg-white/[0.03]"
              />
            </Field>
          </div>
          <Field label="Statement format">
            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="border-white/10 bg-white/[0.03]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={type === "credit" ? "Amount owed" : "Current balance"}>
            <MoneyInput value={balance} onChange={setBalance} />
          </Field>
          <Field label="Colour">
            <ColorPicker value={color} onChange={setColor} />
          </Field>
        </div>
        <DialogFooter className="flex items-center sm:justify-between">
          {account ? (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-aurora-red hover:text-aurora-red"
              disabled={del.isPending}
              onClick={() => {
                if (!confirm(`Delete “${account.name}” and its transactions? This can't be undone.`)) return;
                del.mutate(account.id, {
                  onSuccess: () => {
                    toast.success("Account deleted");
                    setOpen(false);
                  },
                });
              }}
            >
              <Trash2 className="size-4" /> Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={save.isPending}
              className="gap-2 bg-aurora-cyan/15 text-aurora-cyan hover:bg-aurora-cyan/25"
            >
              {save.isPending && <Loader2 className="size-4 animate-spin" />}
              {account ? "Save" : "Add account"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
