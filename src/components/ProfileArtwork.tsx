export function ProfileArtwork({ seed = "0" }: { seed?: string }) {
  const variant = parseInt(seed[0], 16) % 4;
  const background = ["paper", "mist", "sage", "lilac"][variant];
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className="block w-full" fill="var(--color-ink)">
      <rect width="120" height="120" fill={`var(--color-${background})`} />
      <g transform={`rotate(${variant * 90} 60 60)`}>
        <circle cx="79" cy="38" r="25" fill="var(--color-clay)" />
        <path d="M12 45h48v48H12z" transform="rotate(-18 36 69)" fill={variant === 2 ? "var(--color-paper)" : "var(--color-sage)"} />
        <path d="M38 105a34 34 0 0 1 68 0Z" />
        <path d="M0 76 120 32" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />
        <circle cx="37" cy="26" r="7" />
      </g>
    </svg>
  );
}
