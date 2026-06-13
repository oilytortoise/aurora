export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" className="shrink-0">
        <defs>
          <linearGradient id="logo-grad" x1="0" y1="0" x2="32" y2="32">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          <filter id="logo-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#logo-glow)" stroke="url(#logo-grad)" strokeWidth="1.8" fill="none">
          <ellipse cx="16" cy="16" rx="13" ry="6" opacity="0.55" />
          <ellipse cx="16" cy="16" rx="13" ry="6" transform="rotate(60 16 16)" opacity="0.55" />
          <ellipse cx="16" cy="16" rx="13" ry="6" transform="rotate(120 16 16)" opacity="0.55" />
          <circle cx="16" cy="16" r="3.4" fill="url(#logo-grad)" stroke="none" />
        </g>
      </svg>
      {!compact && (
        <div className="leading-none">
          <div className="text-[15px] font-semibold tracking-[0.18em] text-foreground">
            AURORA
          </div>
          <div className="mt-0.5 text-[9px] uppercase tracking-[0.3em] text-muted-foreground">
            Finance Deck
          </div>
        </div>
      )}
    </div>
  );
}
