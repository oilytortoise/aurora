"use client";

import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

// Mounted once in the root layout. Registers the service worker (production
// only — a SW in dev fights HMR and caches stale chunks) and shows a one-time
// "Add to Home Screen" hint on iOS Safari, which has no automatic install prompt.
export function Pwa() {
  useRegisterServiceWorker();
  return <IosInstallHint />;
}

function useRegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {});
    };

    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
}

const HINT_KEY = "aurora.iosInstallHint";

function IosInstallHint() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const ua = navigator.userAgent;
      const isIOS = /iphone|ipad|ipod/i.test(ua);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        // iOS Safari's legacy standalone flag
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      const dismissed = localStorage.getItem(HINT_KEY) === "1";
      if (isIOS && !standalone && !dismissed) setShow(true);
    } catch {
      // private mode / no storage — just don't show the hint
    }
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  return (
    <div
      className="glass-strong fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-2xl border-white/10 px-4 py-3 text-sm shadow-2xl"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      role="status"
    >
      <p className="min-w-0 flex-1 text-foreground/90">
        Install Aurora — tap{" "}
        <Share className="mb-0.5 inline size-4 text-aurora-cyan" aria-label="the Share button" />{" "}
        then <span className="font-medium">Add to Home Screen</span>.
      </p>
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
