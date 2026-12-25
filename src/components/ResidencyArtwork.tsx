import { cn } from "@/lib/utils";

type ResidencyArtworkProps = {
  slug: string;
  categoryCode: string;
  categoryLabel: string;
  className?: string;
};

type ArtworkPalette = {
  background: string;
  accent: string;
  secondary: string;
  ink: string;
};

const artworkPalettes: Record<string, ArtworkPalette> = {
  ecology: {
    background: "var(--color-sage)",
    accent: "var(--color-clay)",
    secondary: "var(--color-paper)",
    ink: "var(--color-ink)",
  },
  research: {
    background: "var(--color-mist)",
    accent: "var(--color-sand)",
    secondary: "var(--color-paper)",
    ink: "var(--color-ink)",
  },
  technology: {
    background: "var(--color-lilac)",
    accent: "var(--color-sage)",
    secondary: "var(--color-charcoal)",
    ink: "var(--color-ink)",
  },
  interdisciplinary: {
    background: "#e4dce5",
    accent: "var(--color-clay)",
    secondary: "var(--color-mist)",
    ink: "var(--color-ink)",
  },
  production: {
    background: "var(--color-clay)",
    accent: "var(--color-sand)",
    secondary: "var(--color-charcoal)",
    ink: "var(--color-ink)",
  },
  community: {
    background: "var(--color-sand)",
    accent: "var(--color-sage)",
    secondary: "var(--color-mist)",
    ink: "var(--color-ink)",
  },
  exhibition: {
    background: "var(--color-paper)",
    accent: "var(--color-clay)",
    secondary: "var(--color-charcoal)",
    ink: "var(--color-ink)",
  },
};

const fallbackPalette: ArtworkPalette = {
  background: "var(--color-paper)",
  accent: "var(--color-mist)",
  secondary: "var(--color-sage)",
  ink: "var(--color-ink)",
};

function ArtworkMotif({ category, palette }: { category: string; palette: ArtworkPalette }) {
  const stroke = `1px solid ${palette.ink}`;
  const accent = { backgroundColor: palette.accent, border: stroke };
  const secondary = { backgroundColor: palette.secondary, border: stroke };
  const ink = { backgroundColor: palette.ink };

  switch (category) {
    case "ecology":
      return (
        <>
          <div className="absolute -right-[9%] top-[13%] aspect-square w-[58%] rounded-full" style={accent} />
          <div className="absolute right-[20%] top-[36%] aspect-square w-[32%] rounded-full" style={secondary} />
          <div className="absolute bottom-[23%] left-[9%] h-px w-[62%] -rotate-1" style={ink} />
        </>
      );
    case "research":
      return (
        <>
          {[18, 36, 54, 72].map(left => (
            <div key={left} className="absolute inset-y-[18%] w-px bg-black/35" style={{ left: `${left}%` }} />
          ))}
          {[31, 50, 69].map(top => (
            <div key={top} className="absolute inset-x-[10%] h-px bg-black/35" style={{ top: `${top}%` }} />
          ))}
          <div className="absolute right-[6%] top-[21%] h-[29%] w-[31%]" style={accent} />
        </>
      );
    case "technology":
      return (
        <>
          <div className="absolute left-[10%] top-[21%] h-[44%] w-[38%]" style={secondary} />
          <div className="absolute right-[10%] top-[12%] h-[31%] w-[30%]" style={accent} />
          <div className="absolute bottom-[21%] right-[18%] h-[22%] w-[44%]" style={{ backgroundColor: palette.background, border: stroke }} />
          {[0, 1, 2].map(index => (
            <div key={index} className="absolute size-3 rounded-full" style={{
              ...accent, bottom: `${16 + index * 10}%`, left: `${20 + index * 10}%`,
            }} />
          ))}
        </>
      );
    case "production":
      return (
        <>
          {[0, 1, 2].map(index => (
            <div key={index} className="absolute h-[17%]" style={{
              ...(index === 1 ? secondary : accent),
              bottom: `${18 + index * 15}%`,
              left: `${11 + index * 10}%`,
              width: `${62 - index * 6}%`,
            }} />
          ))}
          <div className="absolute right-[10%] top-[14%] h-[56%] w-px -rotate-1" style={ink} />
        </>
      );
    case "community":
      return (
        <>
          <div className="absolute left-[25%] top-[34%] h-px w-[43%] origin-left rotate-[17deg]" style={ink} />
          <div className="absolute left-[52%] top-[32%] h-px w-[34%] origin-left rotate-[78deg]" style={ink} />
          <div className="absolute left-[10%] top-[25%] aspect-square w-[26%] rounded-full" style={accent} />
          <div className="absolute left-[47%] top-[13%] aspect-square w-[20%] rounded-full" style={secondary} />
          <div className="absolute left-[61%] top-[51%] aspect-square w-[30%] rounded-full" style={{ backgroundColor: palette.background, border: stroke }} />
        </>
      );
    case "exhibition":
      return (
        <>
          <div className="absolute inset-[11%]" style={{ border: stroke }} />
          <div className="absolute bottom-[19%] left-[17%] h-[42%] w-[25%]" style={accent} />
          <div className="absolute right-[15%] top-[18%] h-[48%] w-[35%]" style={secondary} />
          <div className="absolute inset-x-[12%] top-1/2 h-px bg-black/50" />
        </>
      );
    case "interdisciplinary":
      return (
        <>
          <div className="absolute left-[12%] top-[73%] h-px w-[73%] origin-left -rotate-[26deg]" style={ink} />
          <div className="absolute left-[17%] top-[28%] h-[36%] w-[45%] -rotate-[19deg]" style={secondary} />
          <div className="absolute right-[17%] top-[19%] aspect-square w-[31%] rounded-full" style={accent} />
          <div className="absolute left-[43%] top-[51%] h-[23%] w-[27%] rotate-[13deg] bg-[var(--color-paper)]" style={{ border: stroke }} />
        </>
      );
    default:
      return (
        <>
          <div className="absolute left-[24%] top-[17%] aspect-square w-[44%] rounded-full" style={{ border: stroke }} />
          <div className="absolute left-[33%] top-[29%] aspect-square w-[26%] rounded-full" style={accent} />
          <div className="absolute left-[16%] right-[15%] top-1/2 h-px" style={ink} />
          <div className="absolute right-[21%] top-[44%] h-[12%] w-[12%]" style={secondary} />
        </>
      );
  }
}

export function ResidencyArtwork({ slug, categoryCode, categoryLabel, className }: ResidencyArtworkProps) {
  const palette = artworkPalettes[categoryCode] ?? fallbackPalette;

  return (
    <div
      className={cn("relative h-full w-full overflow-hidden border border-black/15", className)}
      style={{ backgroundColor: palette.background, color: palette.ink }}
      aria-hidden="true"
      data-artwork-slug={slug}
    >
      <ArtworkMotif category={categoryCode} palette={palette} />
      <p className="absolute bottom-2 right-2 z-10 max-w-[92%] text-right text-xs font-bold leading-tight">
        {categoryLabel}
      </p>
    </div>
  );
}
