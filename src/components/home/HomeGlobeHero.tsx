import type { Locale } from "@/i18n/config";
import type { GlobeOpportunity } from "@/modules/opportunities/types";
import { GlobeExperience } from "@/components/home/GlobeExperience";

export function HomeGlobeHero({
  locale,
  markers,
}: {
  locale: Locale;
  markers: GlobeOpportunity[];
}) {
  const copy = locale === "en" ? {
    empty: "No currently open opportunities have a confirmed city on the globe. Explore the full catalog instead.",
    location: "Markers show cities, not exact venues",
  } : {
    empty: "目前没有可确认城市位置的开放机会。你仍可以浏览完整目录。",
    location: "标记代表城市位置，并非场地精确地址",
  };

  return (
    <section className="home-globe-hero" aria-label={locale === "en" ? "Explore residencies on the globe" : "在地球上探索驻留机会"}>
      <div className="home-globe-visual">
        <div className="home-globe-stars" aria-hidden="true" />
        <GlobeExperience markers={markers} />
      </div>

      {markers.length === 0 ? <p className="home-globe-empty">{copy.empty}</p> : null}

      <div className="home-globe-controls">
        <p className="home-globe-hint">{copy.location}</p>
        <a
          className="home-globe-credit"
          href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Earth image: NASA
        </a>
      </div>
    </section>
  );
}
