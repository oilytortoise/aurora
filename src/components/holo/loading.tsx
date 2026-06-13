import { cn } from "@/lib/utils";

export function PageLoader({ label = "Syncing telemetry…" }: { label?: string }) {
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-muted-foreground">
      <div className="relative size-12">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-aurora-cyan border-r-aurora-violet" />
        <div className="absolute inset-2 animate-pulse rounded-full bg-aurora-cyan/10" />
      </div>
      <p className="text-xs uppercase tracking-[0.25em]">{label}</p>
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("glass animate-pulse rounded-2xl", className)} />
  );
}
