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
    mapInfo: "Map information and credits",
  } : {
    empty: "目前没有可确认城市位置的开放机会。你仍可以浏览完整目录。",
    location: "标记代表城市位置，并非场地精确地址",
    mapInfo: "地图说明与来源",
  };

  return (
    <section className="home-globe-hero" aria-label={locale === "en" ? "Explore residencies on the globe" : "在地球上探索驻留机会"}>
      <div className="home-globe-visual">
        <div className="home-globe-stars" aria-hidden="true" />
        <GlobeExperience locale={locale} markers={markers} />
      </div>

      {markers.length === 0 ? <p className="home-globe-empty">{copy.empty}</p> : null}

      <div className="home-globe-controls">
        <details className="home-globe-attribution">
          <summary aria-label={copy.mapInfo} title={copy.mapInfo}>
            <span className="home-globe-attribution-mark" aria-hidden="true">i</span>
          </summary>
          <div className="home-globe-attribution-content">
            <p className="home-globe-hint">{copy.location}</p>
            <p className="home-globe-credit">
              <a
                href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Earth image: NASA
              </a>{" · "}<a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer"
                title={locale === "en" ? "City coordinates: GeoNames, CC BY 4.0" : "城市坐标：GeoNames，CC BY 4.0"}>
                GeoNames (CC BY 4.0)
              </a>
            </p>
          </div>
        </details>
      </div>
    </section>
  );
}
