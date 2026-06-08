import { AiraMark } from "./logo";

/**
 * Faint AIRA logo wash behind page content. Sits absolutely within a
 * `relative` container and never intercepts pointer events.
 */
export function BrandWatermark({ className }: { className?: string }) {
  return (
    <div aria-hidden className={"pointer-events-none absolute inset-0 overflow-hidden " + (className ?? "")}>
      <AiraMark className="absolute -bottom-24 -right-16 h-[520px] w-[520px] rotate-12 opacity-[0.07]" />
      <AiraMark className="absolute -left-24 top-1/3 h-[300px] w-[300px] -rotate-12 opacity-[0.05]" />
    </div>
  );
}
