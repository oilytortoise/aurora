"use client";

import { Check, TriangleAlert, Plus, Pencil, SlidersHorizontal } from "lucide-react";
import { useBudgets, useCategories, useGoals } from "@/hooks/use-aurora";
import { PageLoader } from "@/components/holo/loading";
import { GlassCard, CardHeading } from "@/components/holo/glass-card";
import { BucketRing } from "@/components/dashboard/bucket-ring";
import { RadialProgress } from "@/components/charts/radial-progress";
import { CategoryIcon } from "@/components/holo/icon";
import { Button } from "@/components/ui/button";
import { GoalDialog } from "@/components/budgets/goal-dialog";
import { BudgetManagerDialog } from "@/components/budgets/budget-manager-dialog";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

function budgetColor(pct: number, base: string) {
  if (pct > 100) return "#f87171";
  if (pct > 90) return "#ec4899";
  if (pct > 75) return "#fbbf24";
  return base;
}

export default function BudgetsPage() {
  const { data: budgets, isLoading } = useBudgets();
  const { data: goals } = useGoals();
  const { data: categories } = useCategories();
  if (isLoading || !budgets) return <PageLoader />;

  const overallPct = budgets.totalBudget ? (budgets.totalSpent / budgets.totalBudget) * 100 : 0;
  const budgetByCat = Object.fromEntries(budgets.budgets.map((b) => [b.categoryId, b.amount]));

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard sheen className="p-5">
          <CardHeading title="This month" subtitle="Budget used so far" />
          <div className="mt-4 flex items-center gap-5">
            <RadialProgress pct={overallPct} color={budgetColor(overallPct, "#22d3ee")} size={110} stroke={11}>
              <div className="text-center">
                <div className="font-mono text-lg font-semibold neon-cyan">{overallPct.toFixed(0)}%</div>
                <div className="text-[10px] uppercase text-muted-foreground">used</div>
              </div>
            </RadialProgress>
            <div className="space-y-1.5 text-sm">
              <div>
                <span className="font-mono text-foreground">{formatCurrency(budgets.totalSpent, { whole: true })}</span>
                <span className="text-muted-foreground"> spent</span>
              </div>
              <div>
                <span className="font-mono text-foreground">{formatCurrency(budgets.totalBudget, { whole: true })}</span>
                <span className="text-muted-foreground"> budget</span>
              </div>
              <div>
                <span
                  className={cn(
                    "font-mono",
                    budgets.totalBudget - budgets.totalSpent >= 0 ? "text-aurora-emerald" : "text-aurora-red",
                  )}
                >
                  {formatCurrency(budgets.totalBudget - budgets.totalSpent, { signed: true, whole: true })}
                </span>
                <span className="text-muted-foreground"> remaining</span>
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-2">
          <CardHeading title="50 / 30 / 20" subtitle="This month vs targets" />
          <div className="mt-5">
            <BucketRing buckets={budgets.buckets} />
          </div>
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <CardHeading
          title="Category budgets"
          subtitle="Spent vs allocated this month"
          action={
            categories ? (
              <BudgetManagerDialog
                categories={categories}
                budgetByCat={budgetByCat}
                trigger={
                  <Button size="sm" variant="outline" className="gap-1.5 border-white/15">
                    <SlidersHorizontal className="size-3.5" /> Manage
                  </Button>
                }
              />
            ) : undefined
          }
        />
        <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {budgets.budgets.map((b) => {
            const color = budgetColor(b.pct, b.categoryColor);
            return (
              <div key={b.id} className="flex flex-col items-center gap-2 text-center">
                <RadialProgress pct={b.pct} color={color} size={94} stroke={8}>
                  <span style={{ color }}>
                    <CategoryIcon name={b.categoryIcon} className="size-5" />
                  </span>
                </RadialProgress>
                <div className="text-xs font-medium text-foreground/90">{b.categoryName}</div>
                <div className="text-[11px] text-muted-foreground">
                  <span style={{ color }}>{formatCurrency(b.spent, { whole: true })}</span> /{" "}
                  {formatCurrency(b.amount, { whole: true })}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Savings goals
          </span>
          <GoalDialog
            trigger={
              <Button size="sm" variant="outline" className="gap-1.5 border-white/15">
                <Plus className="size-3.5" /> Add goal
              </Button>
            }
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals?.map((g) => {
              const color = g.color ?? "#22d3ee";
              return (
                <GlassCard key={g.id} className="group relative p-5">
                  <GoalDialog
                    goal={g}
                    trigger={
                      <button className="absolute right-3 top-3 z-10 text-muted-foreground opacity-60 transition-opacity hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100">
                        <Pencil className="size-3.5" />
                      </button>
                    }
                  />
                  <div className="flex items-center gap-4">
                    <RadialProgress pct={g.pct} color={color} size={96} stroke={9}>
                      <div className="text-center">
                        <div className="font-mono text-base font-semibold" style={{ color }}>
                          {g.pct.toFixed(0)}%
                        </div>
                      </div>
                    </RadialProgress>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span style={{ color }}>
                          <CategoryIcon name={g.icon} className="size-4" />
                        </span>
                        <span className="truncate font-medium text-foreground">{g.name}</span>
                      </div>
                      <div className="mt-1.5 font-mono text-sm text-foreground">
                        {formatCurrency(g.currentAmount, { whole: true })}
                        <span className="text-muted-foreground"> / {formatCurrency(g.targetAmount, { whole: true })}</span>
                      </div>
                      {g.projectedDate && (
                        <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                          {g.onTrack === false ? (
                            <TriangleAlert className="size-3 text-aurora-amber" />
                          ) : (
                            <Check className="size-3 text-aurora-emerald" />
                          )}
                          <span className="text-muted-foreground">
                            {g.monthsToGoal === 0
                              ? "Goal reached"
                              : `~${formatDate(g.projectedDate + "-01", { month: "short", year: "numeric" })}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          {goals && goals.length === 0 && (
            <GoalDialog
              trigger={
                <button className="flex min-h-[130px] items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 text-sm text-muted-foreground transition-colors hover:border-white/30 hover:text-foreground">
                  <Plus className="size-4" /> Add your first goal
                </button>
              }
            />
          )}
          </div>
        </div>
    </div>
  );
}
