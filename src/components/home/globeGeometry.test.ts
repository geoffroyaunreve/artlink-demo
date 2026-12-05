import { describe, expect, it } from "vitest";
import { SphereGeometry } from "three";
import { facesGlobeCamera, labelBottomFade, labelPerspectiveScale, pointOnGlobe } from "./globeGeometry";

describe("globe texture coordinates", () => {
  it.each([
    [0, 0, 0.5, 0.5],
    [0, 90, 0.75, 0.5],
    [0, -90, 0.25, 0.5],
    [45, 0, 0.5, 0.75],
  ])("places %d°, %d° at the matching sphere UV", (latitude, longitude, expectedU, expectedV) => {
    const sphere = new SphereGeometry(1, 72, 36);
    const target = pointOnGlobe(latitude, longitude);
    const positions = sphere.getAttribute("position");
    const uv = sphere.getAttribute("uv");
    const match = Array.from({ length: positions.count }, (_, index) => index).find((index) =>
      Math.hypot(
        positions.getX(index) - target[0],
        positions.getY(index) - target[1],
        positions.getZ(index) - target[2],
      ) < 0.001 && Math.abs(uv.getX(index) - expectedU) < 0.001
    );

    expect(match).toBeDefined();
    expect(uv.getY(match!)).toBeCloseTo(expectedV, 3);
    sphere.dispose();
  });
});

describe("surface labels", () => {
  it("shrinks distant labels with a non-linear perspective curve", () => {
    const far = labelPerspectiveScale(0);
    const middle = labelPerspectiveScale(0.5);
    const near = labelPerspectiveScale(1);

    expect(far).toBeGreaterThan(0);
    expect(far).toBeLessThan(middle);
    expect(middle).toBeLessThan(near);
    expect(near).toBe(1);
    expect(near - middle).toBeGreaterThan(middle - far);
  });

  it("keeps the horizon visible for a continuous fade, but hides the back", () => {
    expect(facesGlobeCamera([0, 0, 0.001])).toBe(true);
    expect(facesGlobeCamera([0, 0, -0.001])).toBe(false);
  });

  it("fades a label only after its anchor reaches the bottom, until the card fully exits", () => {
    expect(labelBottomFade(766, 900, 134)).toBe(1);
    expect(labelBottomFade(833, 900, 134)).toBe(0.5);
    expect(labelBottomFade(900, 900, 134)).toBe(0);
  });
});
