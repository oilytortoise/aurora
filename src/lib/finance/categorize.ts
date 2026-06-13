/**
 * Rules engine for auto-categorization. Pure & DB-agnostic — callers pass in
 * a list of rule rows. First match wins, ordered by (priority desc, hitCount
 * desc). Learning happens at the DB layer (manual re-categorize upserts a
 * merchant_exact rule and bumps hitCount).
 */

export interface RuleLike {
  matchType: "merchant_exact" | "keyword" | "regex" | "amount_sign";
  pattern: string;
  categoryId: number;
  priority: number;
  hitCount: number;
}

export interface CategorizeInput {
  description: string;
  merchant?: string | null;
  amount: number; // signed cents
}

export function sortRules<T extends { priority: number; hitCount: number }>(
  rules: T[],
): T[] {
  return [...rules].sort(
    (a, b) => b.priority - a.priority || b.hitCount - a.hitCount,
  );
}

function ruleMatches(rule: RuleLike, input: CategorizeInput): boolean {
  const haystack = `${input.merchant ?? ""} ${input.description}`.toLowerCase();
  switch (rule.matchType) {
    case "merchant_exact":
      return (input.merchant ?? "").toLowerCase() === rule.pattern.toLowerCase();
    case "keyword":
      return haystack.includes(rule.pattern.toLowerCase());
    case "regex":
      try {
        return new RegExp(rule.pattern, "i").test(haystack);
      } catch {
        return false;
      }
    case "amount_sign":
      return rule.pattern === "positive" ? input.amount > 0 : input.amount < 0;
    default:
      return false;
  }
}

/** Returns the matched categoryId, or null when nothing matches. */
export function categorize(
  input: CategorizeInput,
  sortedRules: RuleLike[],
): number | null {
  for (const rule of sortedRules) {
    if (ruleMatches(rule, input)) return rule.categoryId;
  }
  return null;
}
