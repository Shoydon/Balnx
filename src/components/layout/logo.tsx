import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect
        width="32"
        height="32"
        rx="8"
        fill="#0d1424"
        stroke="rgba(124,140,255,0.35)"
        strokeWidth="0.75"
      />
      <rect x="6" y="7" width="15" height="4.5" rx="2.25" fill="#8b9bff" />
      <rect
        x="6"
        y="13.75"
        width="20"
        height="4.5"
        rx="2.25"
        fill="#6677ff"
      />
      <rect x="6" y="20.5" width="15" height="4.5" rx="2.25" fill="#41c9ff" />
    </svg>
  );
}
