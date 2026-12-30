export function Arrow({ direction = "out" }: { direction?: "out" | "down" | "up" }) {
  return (
    <svg aria-hidden="true" className={`arrow arrow-${direction}`} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 19 19 5M5.5 5H19v13.5" />
    </svg>
  );
}

export function Brand({ home = false }: { home?: boolean }) {
  return (
    <a href={home ? "/" : "#top"} aria-label={home ? "Go to portfolio" : "Atharv Mittal, back to top"} className="brand">
      <svg aria-hidden="true" viewBox="0 0 82 40" fill="currentColor">
        <path fillRule="evenodd" d="M0 38 10 2h13l9 36H21.9l-1.3-6.8H11L9.6 38Zm12.5-14.3h6.7l-3.1-15Z" />
        <path d="M33 38V2h12.4l4.8 20L55 2h12v36h-8.8V16.2L53.3 38h-6.6L42 16.2V38Z" />
        <circle cx="76" cy="32.5" r="5.5" fill="var(--accent)" />
      </svg>
    </a>
  );
}
