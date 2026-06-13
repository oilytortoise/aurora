import {
  LayoutDashboard,
  PieChart,
  Waves,
  Landmark,
  TrendingUp,
  Target,
  Repeat,
  ReceiptText,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV: NavItem[] = [
  { label: "Command Deck", href: "/", icon: LayoutDashboard },
  { label: "Spending", href: "/spending", icon: PieChart },
  { label: "Cash Flow", href: "/cashflow", icon: Waves },
  { label: "Accounts", href: "/accounts", icon: Landmark },
  { label: "Investments", href: "/investments", icon: TrendingUp },
  { label: "Budgets & Goals", href: "/budgets", icon: Target },
  { label: "Subscriptions", href: "/subscriptions", icon: Repeat },
  { label: "Transactions", href: "/transactions", icon: ReceiptText },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function titleFor(pathname: string): string {
  const exact = NAV.find((n) => n.href === pathname);
  if (exact) return exact.label;
  const prefix = NAV.filter((n) => n.href !== "/").find((n) =>
    pathname.startsWith(n.href),
  );
  return prefix?.label ?? "Aurora";
}
