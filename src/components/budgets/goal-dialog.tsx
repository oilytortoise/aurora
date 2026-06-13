"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { GoalDTO } from "@/lib/finance/dto";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, MoneyInput, ColorPicker, IconPicker } from "@/components/form/fields";
import { useDeleteGoal, useSaveGoal } from "@/hooks/use-aurora";

const GOAL_ICONS = [
  "Target", "Plane", "Car", "Home", "ShieldCheck", "PiggyBank", "Gift", "Sparkles", "TrendingUp", "HeartPulse",
];

export function GoalDialog({ goal, trigger }: { goal?: GoalDTO; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const save = useSaveGoal();
  const del = useDeleteGoal();

  const [name, setName] = useState(goal?.name ?? "");
  const [target, setTarget] = useState(goal?.targetAmount ?? 0);
  const [current, setCurrent] = useState(goal?.currentAmount ?? 0);
  const [monthly, setMonthly] = useState(goal?.monthlyContribution ?? 0);
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? "");
  const [color, setColor] = useState(goal?.color ?? "#22d3ee");
  const [icon, setIcon] = useState(goal?.icon ?? "Target");

  function submit() {
    if (!name.trim() || target <= 0) {
      toast.error("Add a name and target amount");
      return;
    }
    save.mutate(
      {
        id: goal?.id,
        name: name.trim(),
        targetAmount: target,
        currentAmount: current,
        monthlyContribution: monthly || null,
        targetDate: targetDate || null,
        color,
        icon,
      },
      {
        onSuccess: () => {
          toast.success(goal ? "Goal updated" : "Goal created");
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
          <DialogTitle>{goal ? "Edit goal" : "New savings goal"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Name">
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Emergency fund"
              className="border-white/10 bg-white/[0.03]"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target">
              <MoneyInput value={target} onChange={setTarget} />
            </Field>
            <Field label="Saved so far">
              <MoneyInput value={current} onChange={setCurrent} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly contribution">
              <MoneyInput value={monthly} onChange={setMonthly} />
            </Field>
            <Field label="Target date (optional)">
              <Input
                type="date"
                value={targetDate?.slice(0, 10) ?? ""}
                onChange={(e) => setTargetDate(e.target.value)}
                className="border-white/10 bg-white/[0.03]"
              />
            </Field>
          </div>
          <Field label="Colour">
            <ColorPicker value={color} onChange={setColor} />
          </Field>
          <Field label="Icon">
            <IconPicker value={icon} onChange={setIcon} options={GOAL_ICONS} />
          </Field>
        </div>
        <DialogFooter className="flex items-center sm:justify-between">
          {goal ? (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-aurora-red hover:text-aurora-red"
              disabled={del.isPending}
              onClick={() =>
                del.mutate(goal.id, {
                  onSuccess: () => {
                    toast.success("Goal deleted");
                    setOpen(false);
                  },
                })
              }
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
              {goal ? "Save" : "Create goal"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
