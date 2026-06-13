import {
  type LucideIcon,
  Banknote, PiggyBank, HandCoins, Home, ShoppingCart, Zap, Wifi, TrainFront,
  Fuel, ShieldCheck, HeartPulse, Hammer, Receipt, UtensilsCrossed, Coffee,
  Clapperboard, Repeat, ShoppingBag, Plane, Dumbbell, Sparkles, Gift,
  TrendingUp, ArrowLeftRight, CircleHelp, Target, Car, Wallet, CircleDollarSign,
  Landmark, CreditCard, Circle,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  Banknote, PiggyBank, HandCoins, Home, ShoppingCart, Zap, Wifi, TrainFront,
  Fuel, ShieldCheck, HeartPulse, Hammer, Receipt, UtensilsCrossed, Coffee,
  Clapperboard, Repeat, ShoppingBag, Plane, Dumbbell, Sparkles, Gift,
  TrendingUp, ArrowLeftRight, CircleHelp, Target, Car, Wallet, CircleDollarSign,
  Landmark, CreditCard,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const Cmp = (name && MAP[name]) || Circle;
  return <Cmp className={className} />;
}
