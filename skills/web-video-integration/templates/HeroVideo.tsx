"use client";

import React, { useEffect, useRef, useState } from "react";

export interface HeroVideoProps {
  mp4Src: string;
  webmSrc?: string;
  posterSrc: string;
  className?: string;
  overlayClassName?: string;
  children?: React.ReactNode;
}

/**
 * LCP-safe hero background video:
 * - Instant poster paint
 * - WebM (VP9) + MP4 (H.264 faststart) dual sources
 * - Handles already-cached videos (readyState check on mount)
 * - Respects prefers-reduced-motion (renders static poster only)
 * - Pauses automatically when scrolled out of view
 */
export function HeroVideo({
  mp4Src,
  webmSrc,
  posterSrc,
  className = "",
  overlayClassName = "bg-gradient-to-r from-slate-950/80 via-slate-950/40 to-transparent",
  children,
}: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;

    // Catch videos already buffered from cache before React mounted event listeners.
    if (video.readyState >= 2) {
      setReady(true);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [reducedMotion, mp4Src, webmSrc]);

  return (
    <section
      className={`relative flex w-full min-h-[70vh] items-center overflow-hidden bg-slate-950 ${className}`}
    >
      {/* Static poster layer protects LCP and prevents blank flash */}
      <img
        src={posterSrc}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
        fetchPriority="high"
      />

      {!reducedMotion && (
        <video
          ref={videoRef}
          poster={posterSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedData={() => setReady(true)}
          onCanPlay={() => setReady(true)}
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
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
    </section>
  );
}
