import * as React from "react";
import { cn } from "@/lib/utils";

type Glow = "cyan" | "violet" | "pink" | "none";

export function GlassCard({
  className,
  glow = "none",
  sheen = false,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { glow?: Glow; sheen?: boolean }) {
  return (
    <div
      className={cn(
        "glass relative rounded-2xl",
        sheen && "holo-sheen",
        glow === "cyan" && "glow-ring-cyan",
        glow === "violet" && "glow-ring-violet",
        glow === "pink" && "glow-ring-pink",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeading({
  title,
  subtitle,
  icon,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="flex items-center gap-2.5">
        {icon && <span className="text-aurora-violet/80">{icon}</span>}
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-foreground/90">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
