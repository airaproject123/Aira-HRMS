import { useState } from "react";
import { cn } from "@/lib/utils";

let gid = 0;

/**
 * The AIRA mark, drawn as crisp inline SVG (gradient "A" + violet swoosh).
 * Scales to any size, needs no asset file. If you drop a real logo at
 * apps/web/public/aira-logo.png, use <AiraLogo blend /> to render that instead.
 */
export function AiraMark({ className }: { className?: string }) {
  const [id] = useState(() => `aira-grad-${gid++}`);
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="AIRA" fill="none">
      <defs>
        <linearGradient id={id} x1="6" y1="6" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="0.5" stopColor="#4F46E5" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <path d="M24 4.5 L43.5 43.5 L34 43.5 L24 22.5 L14 43.5 L4.5 43.5 Z" fill={`url(#${id})`} />
      <path
        d="M14.5 34.5 q9.5 7.5 19 0"
        stroke="#C084FC"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Mark inside a soft brand tile — used in the sidebar header. */
export function AiraTile({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 ring-1 ring-white/10", className)}>
      <AiraMark className="h-[62%] w-[62%]" />
    </div>
  );
}

/**
 * App-icon: the actual logo (aira-logo.png) cropped to the "A" inside a dark
 * tile so its black background reads as the tile. Falls back to the SVG mark.
 */
export function AiraAppIcon({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn("grid place-items-center overflow-hidden rounded-xl bg-slate-950 ring-1 ring-black/10", className)}>
      {failed ? (
        <AiraMark className="h-[62%] w-[62%]" />
      ) : (
        <img
          src="/aira-logo.png"
          alt="AIRA"
          onError={() => setFailed(true)}
          className="h-full w-full scale-[1.18] object-cover object-top"
        />
      )}
    </div>
  );
}

/**
 * Optional raster override: renders /aira-logo.png if present, otherwise the
 * SVG mark. `blend` drops a black background on dark surfaces.
 */
export function AiraLogo({ className, blend = false }: { className?: string; blend?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <AiraMark className={className} />;
  return (
    <img
      src="/aira-logo.png"
      alt="AIRA"
      onError={() => setFailed(true)}
      className={cn("object-contain", blend && "mix-blend-screen", className)}
    />
  );
}

/** Wordmark: mark + AIRA lettering. */
export function AiraWordmark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <AiraMark className="h-9 w-9" />
      <span className="text-2xl font-bold tracking-[0.2em] text-white">AIRA</span>
    </div>
  );
}
