"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  AmbientLight,
  BackSide,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import type { CategoryCode, GlobeOpportunity } from "@/modules/opportunities/types";
import type { Locale } from "@/i18n/config";
import { facesGlobeCamera, labelBottomFade, labelPerspectiveScale, pointOnGlobe } from "@/components/home/globeGeometry";

type ProjectedMarker = GlobeOpportunity & {
  x: number;
  y: number;
  depth: number;
  scale: number;
  opacity: number;
};

const categoryColors: Record<CategoryCode, string> = {
  community: "#d88972",
  ecology: "#86ae78",
  exhibition: "#cda568",
  interdisciplinary: "#a18aca",
  production: "#dc947a",
  research: "#829bd0",
  technology: "#7cb9c6",
};
const MAX_PITCH = Math.PI / 3;
const MIN_PITCH = -Math.PI / 3;
const FULL_LABEL_QUERY = "(min-width: 1200px)";

function markerColor(categoryCode: string) {
  return categoryColors[categoryCode as CategoryCode] ?? "#a5a89e";
}

export default function GlobeScene({
  locale,
  markers,
  canvasMountRef,
  fallbackRef,
  onReady,
  onUnavailable,
  onIntroComplete,
  entered,
}: {
  locale: Locale;
  markers: GlobeOpportunity[];
  canvasMountRef: RefObject<HTMLDivElement | null>;
  fallbackRef: RefObject<HTMLDivElement | null>;
  onReady: () => void;
  onUnavailable: () => void;
  onIntroComplete: () => void;
  entered: boolean;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<HTMLElement>(null);
  const pointerTypeRef = useRef("mouse");
  const draggedRef = useRef(false);
  const dismissedHoverRef = useRef<string | null>(null);
  const enteredRef = useRef(entered);
  const startIntroRef = useRef<(() => void) | null>(null);
  const [projected, setProjected] = useState<ProjectedMarker[]>([]);
  const [fullLabels, setFullLabels] = useState(false);
  const [selection, setSelection] = useState<{ slug: string; mode: "pointer" | "touch" } | null>(null);
  const selectedMarker = projected.find((marker) => marker.slug === selection?.slug);
  const copy = locale === "en"
    ? { expand: "Preview", close: "Close preview", selected: "Selected residency opportunity" }
    : { expand: "展开", close: "收起预览", selected: "选中的驻留机会" };

  useEffect(() => {
    if (!selection) return;
    const close = () => setSelection(null);
    const pointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node
        && !sceneRef.current?.contains(event.target)
        && !selectionRef.current?.contains(event.target)) close();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissedHoverRef.current = selection.slug;
        close();
      }
    };
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("keydown", keyDown);
    if (selection.mode === "touch") window.addEventListener("scroll", close, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("keydown", keyDown);
      window.removeEventListener("scroll", close);
    };
  }, [selection]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    const interaction = sceneRef.current;
    const fallback = fallbackRef.current;
    const hero = interaction?.closest<HTMLElement>(".home-globe-hero");
    if (!mount || !interaction || !fallback || !hero) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      // The catalog entry and static globe remain available.
      mount.dataset.webgl = "unsupported";
      onUnavailable();
      return;
    }

    const scene = new Scene();
    const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
    camera.position.set(0, 0, 20);
    camera.lookAt(0, 0, 0);
    const group = new Group();
    group.rotation.order = "XYZ";
    group.rotation.x = -25 * Math.PI / 180;
    group.rotation.y = -1.8;
    scene.add(group);

    const geometry = new SphereGeometry(1, 72, 48);
    const material = new MeshPhongMaterial({ color: 0x31588d, shininess: 12, specular: 0x6889ac });
    group.add(new Mesh(geometry, material));
    const rimGeometry = new SphereGeometry(1.003, 72, 48);
    const rimMaterial = new MeshBasicMaterial({
      color: 0x80baff,
      side: BackSide,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    group.add(new Mesh(rimGeometry, rimMaterial));
    scene.add(new AmbientLight(0xc9ddf6, 1.05));
    const keyLight = new DirectionalLight(0xf0f5ff, 1.35);
    keyLight.position.set(-3, 5, 8);
    scene.add(keyLight);
    const fillLight = new DirectionalLight(0x357acc, 0.35);
    fillLight.position.set(5, -2, 2);
    scene.add(fillLight);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    mount.dataset.webgl = "loading";

    let texture: Texture | null = null;
    let frame = 0;
    let introFrame = 0;
    let inView = true;
    let disposed = false;
    let introPlayed = false;
    let fadeSize = 0;
    const restingYaw = group.rotation.y;
    const fullLabelMedia = window.matchMedia(FULL_LABEL_QUERY);
    const labelHeights = new Map<string, number>();

    const render = () => {
      frame = 0;
      if (disposed || !inView) return;
      const { width, height } = mount.getBoundingClientRect();
      if (!width || !height) return;
      const showFullLabels = fullLabelMedia.matches;
      setFullLabels(showFullLabels);
      if (showFullLabels && interaction.dataset.labelMode === "full") {
        for (const label of interaction.querySelectorAll<HTMLElement>(".home-globe-label:not([hidden])")) {
          const slug = label.dataset.globeLabel;
          if (slug && !labelHeights.has(slug)) labelHeights.set(slug, label.offsetHeight);
        }
      }

      group.updateMatrixWorld(true);
      renderer.render(scene, camera);
      const points = markers.flatMap((marker) => {
        const [x, y, z] = pointOnGlobe(marker.latitude, marker.longitude);
        const normal = new Vector3(x, y, z).applyQuaternion(group.quaternion);
        if (!facesGlobeCamera([normal.x, normal.y, normal.z])) return [];

        // Project the same sphere surface that carries the map texture.
        const surface = new Vector3(x, y, z);
        group.localToWorld(surface);
        const projectedPoint = surface.project(camera);
        const screenX = (projectedPoint.x + 1) * width / 2;
        const screenY = (1 - projectedPoint.y) * height / 2;
        const depth = normal.z;
        const scale = labelPerspectiveScale(depth);
        const horizon = Math.min(1, depth / 0.24);
        const horizonFade = horizon * horizon * (3 - 2 * horizon);
        const cardWidth = showFullLabels ? 280 : 132;
        const cardHeight = showFullLabels ? labelHeights.get(marker.slug) ?? 160 : 31;
        const cardBottom = showFullLabels ? 34 : 20;
        const cardLeft = screenX;
        const cardRight = cardLeft + cardWidth * scale;
        const cardTop = screenY - (cardBottom + cardHeight) * scale;
        // The card can remain visible after its surface point passes below the viewport.
        if (screenX < 0 || screenX > width || screenY < 0 || cardTop >= height) return [];
        const edgeDistance = Math.min(cardLeft, width - cardRight, cardTop, height - screenY);
        const edgeFade = Math.max(0.4, Math.min(1, (edgeDistance + 40) / 100));
        // Fade the label within the same lower band as the map without masking its text.
        const fadeDistance = Math.max(fadeSize, (cardBottom + cardHeight) * scale);
        const bottomFade = labelBottomFade(cardTop, height, fadeDistance);
        return [{
          ...marker,
          x: screenX,
          y: screenY,
          depth,
          scale,
          opacity: horizonFade * (0.68 + 0.32 * depth) * edgeFade * bottomFade ** 2,
        }];
      });
      setProjected(points);
    };

    const scheduleRender = () => {
      if (!frame && !disposed) frame = window.requestAnimationFrame(render);
    };
    const onLabelModeChange = () => {
      setSelection(null);
      scheduleRender();
    };
    fullLabelMedia.addEventListener("change", onLabelModeChange);

    startIntroRef.current = () => {
      if (introPlayed || !texture) return;
      introPlayed = true;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        mount.dataset.globeIntro = "complete";
        onIntroComplete();
        return;
      }

      const duration = 1250;
      let startedAt = 0;
      group.rotation.y = restingYaw - 0.2;
      mount.dataset.globeIntro = "playing";
      const animate = (now: number) => {
        if (disposed) return;
        if (!startedAt) startedAt = now;
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - (1 - progress) ** 3;
        group.rotation.y = restingYaw - 0.2 * (1 - eased);
        scheduleRender();
        if (progress < 1) {
          introFrame = window.requestAnimationFrame(animate);
        } else {
          introFrame = 0;
          mount.dataset.globeIntro = "complete";
          onIntroComplete();
        }
      };
      introFrame = window.requestAnimationFrame(animate);
    };

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      if (!width || !height) return;
      fadeSize = -parseFloat(getComputedStyle(hero).marginBottom);
      const aspect = width / height;
      camera.left = -2 * aspect;
      camera.right = 2 * aspect;
      camera.top = 2;
      camera.bottom = -2;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height); // Also update CSS size when devicePixelRatio > 1.

      const stage = mount.getBoundingClientRect();
      const circle = fallback.getBoundingClientRect();
      const diameter = circle.width;
      const top = circle.top - stage.top;
      group.scale.setScalar(2 * diameter / height);
      group.position.set(0, 2 - 4 * (top + diameter / 2) / height, 0);
      scheduleRender();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) scheduleRender();
    });
    intersectionObserver.observe(mount);

    const drag = { id: -1, startX: 0, startY: 0, yaw: 0, pitch: 0, touch: false };
    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(".home-globe-label")) return;
      if (introFrame) {
        window.cancelAnimationFrame(introFrame);
        introFrame = 0;
        mount.dataset.globeIntro = "complete";
        onIntroComplete();
      }
      drag.id = event.pointerId;
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      drag.yaw = group.rotation.y;
      drag.pitch = group.rotation.x;
      drag.touch = event.pointerType === "touch";
      draggedRef.current = false;
    };
    const pointerMove = (event: PointerEvent) => {
      if (event.pointerId !== drag.id) return;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      if (drag.touch && Math.abs(deltaY) > Math.abs(deltaX)) return;
      if (!draggedRef.current && Math.hypot(deltaX, deltaY) < 6) return;
      if (!draggedRef.current) {
        draggedRef.current = true;
        interaction.setPointerCapture(event.pointerId);
        interaction.dataset.dragging = "true";
        setSelection(null);
      }
      group.rotation.y = drag.yaw + deltaX * 0.005;
      if (!drag.touch) {
        group.rotation.x = Math.min(MAX_PITCH, Math.max(MIN_PITCH, drag.pitch + deltaY * 0.003));
      }
      scheduleRender();
    };
    const pointerEnd = (event: PointerEvent) => {
      if (event.pointerId !== drag.id) return;
      drag.id = -1;
      if (interaction.hasPointerCapture(event.pointerId)) interaction.releasePointerCapture(event.pointerId);
      interaction.dataset.dragging = "false";
      window.setTimeout(() => { draggedRef.current = false; }, 0);
    };
    interaction.addEventListener("pointerdown", pointerDown);
    interaction.addEventListener("pointermove", pointerMove);
    interaction.addEventListener("pointerup", pointerEnd);
    interaction.addEventListener("pointercancel", pointerEnd);
    const clearSelection = (event: MouseEvent) => {
      if (!(event.target instanceof Element && event.target.closest(".home-globe-marker"))) setSelection(null);
    };
    interaction.addEventListener("click", clearSelection);

    const loader = new TextureLoader();
    loader.load("/nasa-blue-marble-bathymetry.jpg", (loaded) => {
      if (disposed) {
        loaded.dispose();
        return;
      }
      texture = loaded;
      texture.colorSpace = SRGBColorSpace;
      material.color.set(0xffffff);
      material.map = texture;
      material.needsUpdate = true;
      mount.dataset.webgl = "ready";
      scheduleRender();
      onReady();
      if (enteredRef.current) startIntroRef.current?.();
    }, undefined, () => {
      mount.dataset.webgl = "unsupported";
      onUnavailable();
    });

    resize();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(introFrame);
      startIntroRef.current = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      fullLabelMedia.removeEventListener("change", onLabelModeChange);
      interaction.removeEventListener("pointerdown", pointerDown);
      interaction.removeEventListener("pointermove", pointerMove);
      interaction.removeEventListener("pointerup", pointerEnd);
      interaction.removeEventListener("pointercancel", pointerEnd);
      interaction.removeEventListener("click", clearSelection);
      texture?.dispose();
      geometry.dispose();
      material.dispose();
      rimGeometry.dispose();
      rimMaterial.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [markers, canvasMountRef, fallbackRef, onReady, onUnavailable, onIntroComplete]);

  useEffect(() => {
    enteredRef.current = entered;
    if (entered) startIntroRef.current?.();
  }, [entered]);

  const renderCard = (marker: ProjectedMarker) => (
    <span className="home-globe-card">
      <span className="home-globe-category-dot" title={marker.category.label} aria-label={marker.category.label} />
      <span className="home-globe-card-copy">
        <span className="home-globe-title">{marker.title}</span>
        <small>{marker.city} · {marker.country}</small>
      </span>
    </span>
  );

  return (
    <div ref={sceneRef} className="home-globe-scene" data-label-mode={fullLabels ? "full" : "compact"}>
      <div className="home-globe-markers">
        {projected.map((marker) => {
          const color = markerColor(marker.category.code);
          const expanded = selection?.slug === marker.slug;
          return (
            <div
              className="home-globe-marker"
              key={marker.slug}
              data-expanded={expanded}
              data-selection-mode={expanded ? selection.mode : undefined}
              onPointerLeave={(event) => {
                if (dismissedHoverRef.current === marker.slug) dismissedHoverRef.current = null;
                if (event.pointerType === "mouse" && selection?.mode === "pointer" && expanded
                  && !event.currentTarget.contains(document.activeElement)) setSelection(null);
              }}
              onBlur={(event) => {
                if (expanded && selection?.mode === "pointer"
                  && !event.currentTarget.contains(event.relatedTarget)) setSelection(null);
              }}
              style={{
                left: marker.x,
                top: marker.y,
                opacity: marker.opacity,
                "--marker-depth": Math.round(marker.depth * 1000),
                "--marker-color": color,
                "--marker-scale": marker.scale,
              } as CSSProperties}
            >
              <span className="home-globe-anchor" aria-hidden="true" />
              {!fullLabels && <button
                type="button"
                className="home-globe-tag"
                data-globe-tag={marker.slug}
                aria-label={`${copy.expand}：${marker.title}，${marker.city} · ${marker.country}`}
                aria-expanded={expanded}
                aria-controls={expanded ? `globe-details-${marker.slug}` : undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && !draggedRef.current && dismissedHoverRef.current !== marker.slug) setSelection({ slug: marker.slug, mode: "pointer" });
                }}
                onPointerDown={(event) => { pointerTypeRef.current = event.pointerType; }}
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) setSelection({ slug: marker.slug, mode: "pointer" });
                }}
                onClick={(event) => {
                  if (!draggedRef.current) setSelection({ slug: marker.slug, mode: event.detail !== 0 && pointerTypeRef.current !== "mouse" ? "touch" : "pointer" });
                }}
              >
                <span className="home-globe-category-dot" title={marker.category.label} aria-hidden="true" />
                <span className="home-globe-tag-title">{marker.title}</span>
              </button>}
              <Link
                className="home-globe-label"
                href={marker.href}
                data-globe-label={marker.slug}
                id={expanded && selection?.mode === "pointer" ? `globe-details-${marker.slug}` : undefined}
                hidden={!fullLabels && (!expanded || selection?.mode !== "pointer")}
              >
                {renderCard(marker)}
              </Link>
            </div>
          );
        })}
      </div>
      {selection?.mode === "touch" && selectedMarker ? createPortal(
        <aside
          ref={selectionRef}
          className="home-globe-selection"
          id={`globe-details-${selectedMarker.slug}`}
          aria-label={copy.selected}
          style={{ "--marker-color": markerColor(selectedMarker.category.code) } as CSSProperties}
        >
          <button type="button" className="home-globe-selection-close" aria-label={copy.close} onClick={() => setSelection(null)}><X size={20} /></button>
          <Link href={selectedMarker.href} className="home-globe-selected-link">{renderCard(selectedMarker)}</Link>
        </aside>,
        document.body,
      ) : null}
    </div>
  );
}
