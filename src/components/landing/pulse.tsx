export function Pulse({ scanning = false, className }: { scanning?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <path
        className="pulse-trace"
        data-scanning={scanning}
        pathLength={1}
        d="M0 32 H360 l14 0 l10 -7 l12 7 H470 l8 5 l12 -34 l14 54 l10 -25 H640 l14 -9 l16 9 H1200"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
