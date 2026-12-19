# CineWeb Video Studio

An unofficial, community-built Antigravity plugin combining **Higgsfield-style cinematic AI video direction** with **production website AI video integration**.

> **Note:** This plugin is not affiliated with or endorsed by Higgsfield AI.

## What's Inside

- **Skills**
  - `cinema-director` — Director's Panel shot specs, explicit camera motion presets (crash zoom, FPV drone, crane, Snorricam, dolly zoom, orbital arc, seamless loop), lens/lighting lock, and subject-vs-camera separation. Includes `references/camera-presets.md`.
  - `higgsfield-api-pipeline` — Server-side Higgsfield API integration (`api.higgsfield.ai`, Python `higgsfield-client`, Node/TS `@higgsfield/client/v2`), async submit/poll/cancel routes, multi-provider adapter pattern, and FFmpeg web encoding scripts (`scripts/encode-web-video.sh` and `scripts/encode-web-video.ps1`).
  - `web-video-integration` — LCP-safe hero background loops, scroll-scrubbed videos (with mobile and `prefers-reduced-motion` fallbacks), and dynamic AI video generation UI widgets. Includes ready-to-use templates (`templates/HeroVideo.tsx`, `templates/ScrollScrubVideo.tsx`, `templates/VideoGeneratorWidget.tsx`, `templates/hero-video.html`).
- **Agent**
  - `cineweb-architect` — End-to-end specialist for planning a cinematic shot list, wiring the server-side generation API, encoding assets for the web, and integrating the player into a site.
- **Rules**
  - `rules/AGENTS.md` — Always-on guardrails for server-side secret handling, explicit camera direction, honest API usage, and LCP-safe web video embedding.

## How to Add This Plugin in Antigravity

### Option 1: Global Install (Recommended — works in all projects)

**Windows (PowerShell):**
```powershell
git clone https://github.com/ronak18052008/cineweb-video.git "$env:USERPROFILE\.gemini\config\plugins\cineweb-video"
```

**macOS / Linux:**
```bash
git clone https://github.com/ronak18052008/cineweb-video.git ~/.gemini/config/plugins/cineweb-video
```

### Option 2: Single-Project (Workspace) Install

Inside your project root:
```bash
git clone https://github.com/ronak18052008/cineweb-video.git .agents/plugins/cineweb-video
```

### Option 3: Manual Download (No Git Required)

1. Click **Code -> Download ZIP** on https://github.com/ronak18052008/cineweb-video.
2. Extract the archive and rename the folder to `cineweb-video`.
3. Move it to:
   - **Windows:** `%USERPROFILE%\.gemini\config\plugins\cineweb-video\`
   - **macOS / Linux:** `~/.gemini/config/plugins/cineweb-video/`

### Verify & Enable in Antigravity

1. Open Antigravity and go to **Customizations / Plugins**.
2. Confirm **CineWeb Video Studio** (`cineweb-video`) appears and is toggled **ON**.
   - It ships enabled by default with no required credentials or setup.
   - If it does not appear immediately, refresh the Plugins page or restart Antigravity so the UI cache picks up the new folder.
3. Try one of these starter prompts in chat:
   - *"Design a Higgsfield-style shot plan and prompt with locked camera motion for my product hero video"*
   - *"Add a server-side Higgsfield API video generation endpoint and polling UI to my Next.js site"*
   - *"Optimize and embed an AI-generated video as an LCP-safe hero background or scroll-scrubbed section"*

### Update or Uninstall

- **Update:**
  ```bash
  git -C ~/.gemini/config/plugins/cineweb-video pull
  ```
- **Uninstall:** Toggle it off or delete it from the **Customizations / Plugins** page in Antigravity (or remove the `cineweb-video` folder).

## Prerequisites & Server-Side Environment Variables

- **FFmpeg** (optional, required only for `encode-web-video` scripts):
  - Windows: `winget install Gyan.FFmpeg`
  - macOS: `brew install ffmpeg`
  - Linux: `sudo apt install ffmpeg`

No credentials are stored in this plugin. When wiring a live backend, add your key to your website project's **server-side** environment:

- **Higgsfield Python SDK (`higgsfield-client`):** `HF_KEY="KEY_ID:KEY_SECRET"`
- **Higgsfield Node/TS SDK (`@higgsfield/client/v2`):** `HF_CREDENTIALS="KEY_ID:KEY_SECRET"`
- **Next.js proxy allowlist:** `HF_ALLOWED_MODELS="model-a,model-b"` (exact verified model paths from your Open Higgsfield console)

Keys are issued from `https://open.higgsfield.ai/api-keys`. Never place keys in `NEXT_PUBLIC_*`, `VITE_*`, or client-side bundles.

## Companion Plugins

- For cutting, captioning, music, and timeline export of generated clips, the `invideo` plugin includes `higgsfield-to-invideo`.
- For direct MCP-driven generation via Kling AI, use the `kling-ai` plugin alongside `cinema-director` shot specs.

## Author & License

- **Author:** [Ronak Marvaniya](https://github.com/ronak18052008) (`ronakmarvaniya1805@gmail.com`)
- **Repository:** https://github.com/ronak18052008/cineweb-video
- **License:** [MIT](LICENSE)
