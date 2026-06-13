import { cn } from "@/lib/utils";

type Tone = "cyan" | "violet" | "pink" | "emerald" | "default";

const TONE: Record<Tone, string> = {
  cyan: "neon-cyan",
  violet: "neon-violet",
  pink: "neon-pink",
  emerald: "neon-emerald",
  default: "text-foreground",
};

export function NeonStat({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={cn("font-mono font-medium tracking-tight", TONE[tone], className)}>
      {children}
    </span>
  );
}
