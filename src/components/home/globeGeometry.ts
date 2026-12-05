export type GlobeVector = [number, number, number];

// Longitude is aligned to the bundled equirectangular globe texture.
export function pointOnGlobe(latitude: number, longitude: number): GlobeVector {
  const lat = latitude * Math.PI / 180;
  const lon = longitude * Math.PI / 180;
  return [
    Math.cos(lat) * Math.cos(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(lon),
  ];
}

export function facesGlobeCamera(normal: GlobeVector) {
  // The fixed orthographic camera looks along -Z, so the back hemisphere is
  // never interactive even when its projected coordinates overlap the front.
  return normal[2] > 0;
}

// Pinhole perspective for labels on the visible hemisphere. The globe itself
// keeps its fixed orthographic framing; depth 1 is closest to the viewer.
export function labelPerspectiveScale(depth: number) {
  const cameraDistance = 3.4;
  return (cameraDistance - 1) / (cameraDistance - depth);
}

export function labelBottomFade(cardTop: number, viewportHeight: number, fadeDistance: number) {
  return Math.max(0, Math.min(1, (viewportHeight - cardTop) / fadeDistance));
}
