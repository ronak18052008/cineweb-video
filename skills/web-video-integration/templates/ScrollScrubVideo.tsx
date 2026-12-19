"use client";

import React, { useEffect, useRef, useState } from "react";

export interface ScrollScrubVideoProps {
  mp4Src: string;
  webmSrc?: string;
  posterSrc: string;
  /** Scroll track height in viewport heights (e.g. 260 => 260vh). */
  trackHeightVh?: number;
  className?: string;
  overlayClassName?: string;
  children?: React.ReactNode;
}

/**
 * Dependency-free scroll-scrubbed video component.
 * Encode source with short GOP (-g 15 -keyint_min 15 -sc_threshold 0 -movflags +faststart).
 * Falls back to static poster on reduced-motion or narrow mobile viewports (< 768px).
 */
export function ScrollScrubVideo({
  mp4Src,
  webmSrc,
  posterSrc,
  trackHeightVh = 260,
  className = "",
  overlayClassName = "bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/35",
  children,
}: ScrollScrubVideoProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [enableScrub, setEnableScrub] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopMq = window.matchMedia("(min-width: 768px)");
    const update = () => setEnableScrub(!motionMq.matches && desktopMq.matches);
    update();
    motionMq.addEventListener("change", update);
    desktopMq.addEventListener("change", update);
    return () => {
      motionMq.removeEventListener("change", update);
      desktopMq.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enableScrub) return;
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video) return;

    if (video.readyState >= 2) {
      setReady(true);
    }

    let targetTime = 0;
    let rafId = 0;
    let active = true;
    let inView = true;

    const updateTarget = () => {
      if (!video.duration || Number.isNaN(video.duration)) return;
      const rect = container.getBoundingClientRect();
      const maxScroll = Math.max(container.offsetHeight - window.innerHeight, 1);
      const progress = Math.min(Math.max(-rect.top / maxScroll, 0), 1);
      targetTime = progress * video.duration;
    };

    const tick = () => {
      if (!active) return;
      // Avoid queuing overlapping seeks while decoding, and pause work off-screen.
      if (inView && !video.seeking && video.readyState >= 2 && video.duration) {
        const delta = targetTime - video.currentTime;
        if (Math.abs(delta) > 0.015) {
          const next = video.currentTime + delta * 0.2;
          video.currentTime = Math.min(Math.max(next, 0), video.duration);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    observer.observe(container);

    const onScroll = () => updateTarget();
    const onMetadata = () => updateTarget();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    video.addEventListener("loadedmetadata", onMetadata);

    updateTarget();
    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      video.removeEventListener("loadedmetadata", onMetadata);
    };
  }, [enableScrub, mp4Src, webmSrc]);

  return (
    <section
      ref={containerRef}
      style={
        enableScrub
          ? { height: `${trackHeightVh}vh` }
          : undefined
      }
      className={`relative w-full min-h-screen bg-slate-950 ${
        enableScrub ? "" : "md:min-h-screen"
      } ${className}`}
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden">
        <img
          src={posterSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          fetchPriority="high"
        />

        {enableScrub && (
          <video
            ref={videoRef}
            poster={posterSrc}
            muted
            playsInline
            preload="auto"
            onLoadedData={() => setReady(true)}
            onCanPlay={() => setReady(true)}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              ready ? "opacity-100" : "opacity-0"
            }`}
          >
            {webmSrc && <source src={webmSrc} type="video/webm" />}
            <source src={mp4Src} type="video/mp4" />
          </video>
        )}

        {overlayClassName && (
          <div
            className={`pointer-events-none absolute inset-0 ${overlayClassName}`}
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 w-full">{children}</div>
      </div>
    </section>
  );
}
