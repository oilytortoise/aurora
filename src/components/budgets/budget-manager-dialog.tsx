"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { CategoryDTO } from "@/lib/finance/dto";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MoneyInput } from "@/components/form/fields";
import { CategoryIcon } from "@/components/holo/icon";
import { useUpsertBudget } from "@/hooks/use-aurora";

export function BudgetManagerDialog({
  categories,
  budgetByCat,
  trigger,
}: {
  categories: CategoryDTO[];
  budgetByCat: Record<number, number>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const upsert = useUpsertBudget();
  const editable = categories.filter((c) => !c.isIncome && c.bucket);
  const [amounts, setAmounts] = useState<Record<number, number>>({ ...budgetByCat });

  async function save() {
    const changed = editable.filter((c) => (amounts[c.id] ?? 0) !== (budgetByCat[c.id] ?? 0));
    if (!changed.length) {
      setOpen(false);
      return;
    }
    await Promise.all(
      changed.map((c) => upsert.mutateAsync({ categoryId: c.id, amount: amounts[c.id] ?? 0 })),
    );
    toast.success(`Updated ${changed.length} budget${changed.length > 1 ? "s" : ""}`);
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setAmounts({ ...budgetByCat });
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="glass-strong max-w-md border-white/10">
        <DialogHeader>
          <DialogTitle>Manage budgets</DialogTitle>
          <DialogDescription>Set a monthly limit per category. Leave at $0 to remove.</DialogDescription>
        </DialogHeader>
        <div className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
          {editable.map((c) => (
            <div key={c.id} className="flex items-center gap-3">
              <span
                className="grid size-8 shrink-0 place-items-center rounded-lg"
                style={{ background: `${c.color}1f`, color: c.color }}
              >
                <CategoryIcon name={c.icon} className="size-4" />
              </span>
              <span className="flex-1 truncate text-sm text-foreground/90">{c.name}</span>
              <div className="w-28">
                <MoneyInput
                  value={amounts[c.id] ?? 0}
                  onChange={(cents) => setAmounts((a) => ({ ...a, [c.id]: cents }))}
                />
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={upsert.isPending}
            className="gap-2 bg-aurora-cyan/15 text-aurora-cyan hover:bg-aurora-cyan/25"
          >
            {upsert.isPending && <Loader2 className="size-4 animate-spin" />}
            Save budgets
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
