/**
 * Full-viewport ambient backdrop: layered neon gradient orbs (aurora) drifting
 * behind frosted-glass surfaces, with a holographic grid + scanline overlay.
 * Pure CSS animation (respects prefers-reduced-motion via globals.css).
 */
export function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div
        className="absolute -left-[15%] -top-[20%] h-[65vh] w-[55vw] rounded-full opacity-50 blur-[130px] animate-aurora-drift"
        style={{ background: "radial-gradient(circle, rgba(34,211,238,0.55), transparent 62%)" }}
      />
      <div
        className="absolute -right-[12%] top-[5%] h-[60vh] w-[50vw] rounded-full opacity-45 blur-[130px] animate-aurora-drift"
        style={{
          background: "radial-gradient(circle, rgba(167,139,250,0.5), transparent 62%)",
          animationDelay: "-8s",
        }}
      />
      <div
        className="absolute bottom-[-25%] left-[20%] h-[60vh] w-[55vw] rounded-full opacity-35 blur-[140px] animate-aurora-drift"
        style={{
          background: "radial-gradient(circle, rgba(236,72,153,0.4), transparent 60%)",
          animationDelay: "-16s",
        }}
      />
      <div className="absolute inset-0 holo-grid opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_85%)]" />
      <div className="absolute inset-0 scanlines" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background to-transparent" />
    </div>
  );
}
