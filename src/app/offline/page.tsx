import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Offline",
};

// Shown by the service worker when a navigation can't reach the network.
// Kept self-contained (no app shell / data) so it renders fully offline.
export default function OfflinePage() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="glass-strong relative flex size-20 items-center justify-center rounded-2xl glow-ring-violet">
        <WifiOff className="size-9 text-aurora-violet" />
      </div>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold tracking-tight">You&rsquo;re offline</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Aurora needs a connection to reach your data. Reconnect and it&rsquo;ll
          pick up right where you left off.
        </p>
      </div>
      <a
        href="/"
        className="rounded-xl bg-aurora-cyan/15 px-4 py-2 text-sm font-medium text-aurora-cyan transition-colors hover:bg-aurora-cyan/25"
      >
        Try again
      </a>
    </main>
  );
}
