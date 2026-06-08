import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-cyan-500 to-blue-500",
  "from-fuchsia-500 to-pink-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const idx = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length;
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-semibold text-white",
        GRADIENTS[idx],
        className,
      )}
    >
      {initials(name) || "?"}
    </div>
  );
}
