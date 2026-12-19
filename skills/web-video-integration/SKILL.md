---
name: web-video-integration
description: Embed AI-generated videos into websites safely and cinematically — LCP-safe hero autoplay loops, scroll-scrubbed video playback, responsive mobile fallbacks, prefers-reduced-motion support, and interactive AI video generation widgets with polling/cancel UI. Use when adding or optimizing AI video in HTML, React, or Next.js sites.
---

# Web Video Integration

Turn cinematic AI clips (from Higgsfield, Kling, Veo, Runway, or similar tools) into smooth, fast, accessible website experiences without hurting **LCP**, **CLS**, or mobile battery life.

## Integration Modes

| Mode | When to Use | Template |
| --- | --- | --- |
| **Hero Background Loop** | Ambient 3–6s looping background behind HTML headline/CTA | [templates/HeroVideo.tsx](templates/HeroVideo.tsx) or [templates/hero-video.html](templates/hero-video.html) |
| **Scroll-Scrubbed Sequence** | Video frames track scroll position forward/backward | [templates/ScrollScrubVideo.tsx](templates/ScrollScrubVideo.tsx) |
| **Dynamic AI Video Widget** | Visitor enters prompt / uploads image and generates video via backend proxy | [templates/VideoGeneratorWidget.tsx](templates/VideoGeneratorWidget.tsx) + `higgsfield-api-pipeline` |

## Production Checklist (Every Mode)

1. **Dual-source encoding:** Provide `.webm` (VP9) first, `.mp4` (H.264 `+faststart`) second, audio stripped (`-an`). Target **< 1.5–2.5 MB** for a 4–5s hero loop.
2. **Instant LCP poster:** Always include `poster` (`.jpg`/`.webp` matching first frame) and pre-size the container (`aspect-video` / fixed height) so CLS stays `0`.
3. **Autoplay reliability:** Always set `muted`, `playsInline`, `loop` (for hero), and fade in on `onCanPlay` / `loadeddata` so visitors never see a blank black flash.
4. **Accessibility & battery:** Honor `prefers-reduced-motion: reduce` by showing only the static poster (no autoplay or scroll-scrubbing). Pause autoplay videos when scrolled out of view via `IntersectionObserver`.
5. **Scroll-scrub encoding rule:** Standard video GOPs stutter when scrubbing backward. Encode with `Mode=scrub` (`-g 15 -keyint_min 15 -sc_threshold 0`) via `encode-web-video` in `higgsfield-api-pipeline`. On mobile (`< 768px`), fall back to the poster or a lightweight compressed loop (or swap to a preloaded `<canvas>` image sequence if frame-exact iOS scrubbing is required).
6. **Clean HTML overlays:** Never bake marketing headlines or buttons into the AI video itself. Overlay crisp HTML/CSS typography with a subtle gradient scrim for AA/AAA contrast.

## Dynamic AI Video Widget State Machine

When building an interactive "Generate Video" embed on a site:

- `idle` -> User configures prompt, optional source image, aspect ratio, and **camera preset** (from `cinema-director`).
- `submitting` -> `POST /api/video/generate` (returns `{ requestId }`). Disable double-submit.
- `queued` / `processing` -> Poll `GET /api/video/{requestId}` with gentle backoff (2s -> 4s -> 6s max), show progress indicator + **Cancel** button (`DELETE /api/video/{requestId}`).
- `completed` -> Swap poster smoothly into `<video controls playsInline muted autoPlay loop>` with download/share link.
- `failed` / `cancelled` -> Surface actionable error message and allow one-click retry with the user's preserved inputs.

Always abort active polling timers in `useEffect` cleanup (or `AbortController`) so unmounted widgets do not leak requests.
