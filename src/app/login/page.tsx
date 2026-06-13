"use client";

import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { AuroraBackground } from "@/components/holo/aurora-background";
import { GlassCard } from "@/components/holo/glass-card";
import { Logo } from "@/components/layout/logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.href = "/";
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Incorrect password");
      setLoading(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center px-4">
      <AuroraBackground />
      <GlassCard sheen className="w-full max-w-sm p-7">
        <div className="flex justify-center">
          <Logo />
        </div>
        <form onSubmit={submit} className="mt-7 space-y-3">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="password"
              autoFocus
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-white/10 bg-white/[0.03] pl-9"
            />
          </div>
          {error && <p className="text-xs text-aurora-red">{error}</p>}
          <Button
            type="submit"
            disabled={loading}
            className="w-full gap-2 bg-aurora-cyan/15 text-aurora-cyan hover:bg-aurora-cyan/25"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            Unlock
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
