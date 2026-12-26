"use client";

import dynamic from "next/dynamic";
import { Hand } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { GlobeOpportunity } from "@/modules/opportunities/types";

const GlobeScene = dynamic(() => import("@/components/home/GlobeScene"), { ssr: false });

export function GlobeExperience({ locale, markers }: { locale: Locale; markers: GlobeOpportunity[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const globeMapRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [entered, setEntered] = useState(false);
  const [revealComplete, setRevealComplete] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [hintInView, setHintInView] = useState(false);
  const [hintComplete, setHintComplete] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);
  const handleUnavailable = useCallback(() => setUnavailable(true), []);
  const handleIntroComplete = useCallback(() => setIntroComplete(true), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px -18% 0px", threshold: 0.18 });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHintInView(true);
        observer.disconnect();
      }
    }, { threshold: 0.45 });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frame = window.requestAnimationFrame(() => setRevealComplete(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={rootRef}
      className="home-globe-experience"
      data-globe-ready={ready}
      data-globe-unavailable={unavailable}
      data-globe-entered={entered}
      data-globe-reveal-complete={revealComplete}
      onPointerDownCapture={() => setHintComplete(true)}
      onTransitionEnd={(event) => {
        if (event.target === globeMapRef.current && event.propertyName === "transform") setRevealComplete(true);
      }}
    >
      <div className="home-globe-visual" aria-hidden="true">
        <div className="home-globe-stars" />
        <div ref={globeMapRef} className="home-globe-map">
          <div ref={fallbackRef} className="home-globe-fallback" />
          <div ref={canvasMountRef} className="home-globe-interaction" />
        </div>
      </div>
      <GlobeScene
        locale={locale}
        markers={markers}
        canvasMountRef={canvasMountRef}
        fallbackRef={fallbackRef}
        onReady={handleReady}
        onUnavailable={handleUnavailable}
        onIntroComplete={handleIntroComplete}
        entered={entered}
      />
      {ready && revealComplete && introComplete && hintInView && !hintComplete ? (
        <div
          className="home-globe-drag-hint"
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setHintComplete(true);
          }}
        >
          <svg className="home-globe-drag-hint-arrows" viewBox="0 0 184 84" fill="none">
            <path className="home-globe-drag-hint-arc" d="M18 58 Q92 -2 166 58" stroke="currentColor" strokeWidth="1.5" />
            <path className="home-globe-drag-hint-glint" d="M18 58 Q92 -2 166 58" stroke="currentColor" strokeWidth="2.5" strokeDasharray="24 200" />
            <path d="M29 44 18 58 33 56M151 56 166 58 155 44" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
          </svg>
          <span className="home-globe-drag-hint-hand"><Hand size={34} strokeWidth={1.7} /></span>
        </div>
      ) : null}
    </div>
  );
}
