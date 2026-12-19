---
name: higgsfield-api-pipeline
description: Build secure server-side AI video generation pipelines using the Higgsfield API (Python higgsfield-client, Node/TS @higgsfield/client/v2, or REST https://api.higgsfield.ai) with async submit/poll/cancel workflows, multi-provider adapter patterns, and FFmpeg encoding scripts for web delivery. Use when integrating AI video generation into a backend, Next.js App Router, Worker, or build pipeline.
---

# Higgsfield API Pipeline & Web Encoding

Wire AI video generation strictly **server-side** so API keys never leak to browsers, handle asynchronous job lifecycles cleanly, and encode raw outputs into lightweight web-ready formats before embedding them on a website.

Read [references/provider-patterns.md](references/provider-patterns.md) for the full REST lifecycle, Next.js App Router proxy routes, and multi-provider adapter interface.

## Authentication (Server-Side Only)

Keys use the `KEY_ID:KEY_SECRET` pair format generated at `https://open.higgsfield.ai/api-keys`.

- **Direct REST Header:** `Authorization: Key YOUR_KEY_ID:YOUR_KEY_SECRET`
- **Python SDK (`higgsfield-client`):** `HF_KEY="KEY_ID:KEY_SECRET"`
- **Node/TS SDK (`@higgsfield/client/v2`):** `HF_CREDENTIALS="KEY_ID:KEY_SECRET"`

Never place credentials in client components, `NEXT_PUBLIC_*`, `VITE_*`, or browser JS. Always proxy generation, status polling, and cancellation through server endpoints.

## Official SDK Quick Reference

### TypeScript / Node.js (Server-Side)

```bash
npm install @higgsfield/client
```

```ts
import { config, higgsfield } from "@higgsfield/client/v2";

config({
  credentials: process.env.HF_CREDENTIALS, // "KEY_ID:KEY_SECRET"
});

// Blocking helper with polling (use only in background workers/CLI scripts).
// For web requests, prefer submit + polling endpoint (see references/provider-patterns.md).
const result = await higgsfield.subscribe(modelPath, {
  input: {
    prompt,
    aspect_ratio: "16:9",
  },
  withPolling: true,
});
```

### Python

```bash
pip install higgsfield-client
```

```python
import higgsfield_client

# Reads HF_KEY from environment
result = higgsfield_client.subscribe(
    model_path,
    arguments={
        "prompt": prompt,
    },
)
```

For fine-grained lifecycle control in Python, use `submit()` / `submit_async()` plus upload utilities (`upload`, `upload_file`, `upload_image`) for image-to-video inputs.

> Always verify the exact `model_path` and accepted `input` schema in your Open Higgsfield console (`https://open.higgsfield.ai/`) before deploying—never guess model version strings.

## Async REST Lifecycle (`https://api.higgsfield.ai`)

| Action | Method & Path |
| --- | --- |
| Submit generation job | `POST /v2/models/{model_path}` |
| Poll job status | `GET /requests/{request_id}/status` |
| Fetch completed result | `GET /requests/{request_id}/result` |
| Cancel queued/running job | `POST /requests/{request_id}/cancel` |

For interactive website widgets:
1. Client sends validated shot parameters (never credentials) to `POST /api/video/generate`.
2. Server enforces rate limits / auth / allowed `model_path` allowlist, submits to Higgsfield, and returns `{ requestId }`.
3. Client polls `GET /api/video/{requestId}` (or listens via webhook/SSE/DB update) with exponential backoff (e.g., 2s -> 4s -> 6s) and supports `POST /api/video/{requestId}/cancel`.
4. Once completed, download and re-encode/cache the final asset on your own CDN/object storage (R2, S3, Vercel Blob) rather than relying indefinitely on temporary generation URLs.

## Optimize Output for Websites (FFmpeg)

Raw AI videos are high-bitrate and often have long keyframe intervals that break scroll scrubbing and tank LCP. Run the bundled scripts in this skill:

- **Windows PowerShell:** [scripts/encode-web-video.ps1](scripts/encode-web-video.ps1)
  ```powershell
  .\scripts\encode-web-video.ps1 -InputFile hero-raw.mov -OutDir public\videos -Name hero -Mode scrub -PosterTime 0
  ```
- **macOS / Linux:** [scripts/encode-web-video.sh](scripts/encode-web-video.sh)
  ```bash
  bash ./scripts/encode-web-video.sh hero-raw.mov public/videos hero scrub 1920 0
  ```

Outputs:
- `{name}.mp4` (H.264, `yuv420p`, even-dimension safe scaling, `-movflags +faststart`, audio stripped; short GOP `-g 15 -keyint_min 15 -sc_threshold 0` when `scrub` mode is selected)
- `{name}.webm` (VP9 with `-row-mt 1 -cpu-used 2`, smaller footprint for modern browsers)
- `{name}-poster.jpg` (frame extracted at `PosterTime` for instant LCP painting)
