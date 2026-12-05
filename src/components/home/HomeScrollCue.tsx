"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";

export function HomeScrollCue({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(true);
  const [cueRevealed, setCueRevealed] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    const nextSection = document.getElementById("home-next-section");
    if (!nextSection) return;

    const update = () => {
      const contentTop = nextSection.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(nextSection).paddingTop);
      setVisible(contentTop > window.innerHeight);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setCueRevealed(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const scrollToNextSection = () => {
    const nextSection = document.getElementById("home-next-section");
    if (!nextSection) return;
    const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 80;
    const contentTop = nextSection.offsetTop + Number.parseFloat(getComputedStyle(nextSection).paddingTop);
    window.scrollTo({
      top: contentTop - headerHeight - 24,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  if (!visible) return null;
  return (
    <button
      type="button"
      className="home-scroll-cue"
      data-intro-complete={introComplete}
      data-cue-revealed={cueRevealed}
      aria-label={locale === "en" ? "Scroll to curated residencies" : "向下滚动至精选驻留机会"}
      aria-hidden={!cueRevealed}
      tabIndex={cueRevealed ? 0 : -1}
      onClick={scrollToNextSection}
    >
      <svg viewBox="0 0 64 72" fill="none" aria-hidden="true" onAnimationEnd={() => setIntroComplete(true)}>
        <path d="M32 32v33M9 42l23 23 23-23" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" strokeLinejoin="miter" />
      </svg>
    </button>
  );
}
