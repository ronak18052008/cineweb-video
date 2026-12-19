---
name: cinema-director
description: Design Higgsfield-style cinematic AI video shot specs with locked camera presets, multi-axis motion control, lens/lighting parameters, and clean subject-vs-camera separation. Use when planning, prompting, or storyboarding AI video shots (image-to-video or text-to-video) for Higgsfield, Kling, Veo, Runway, or similar generators, especially for website heroes, product reveals, and scroll-scrubbed sequences.
---

# Cinema Director (Higgsfield-Style Shot Engineering)

Treat AI video generation like a real **Director's Panel** instead of open-ended text guessing. Lock camera movement, optics, lighting, framing, and pacing as explicit fields so every shot is reproducible, web-ready, and visually cohesive across a site.

Read [references/camera-presets.md](references/camera-presets.md) whenever selecting camera moves, multi-axis combos, or web-safe loop choreography.

## Workflow

1. **Define the delivery target first**
   - Placement on site: `hero-loop`, `scroll-scrub`, `product-reveal`, `feature-card`, or `social-promo`.
   - Aspect ratio: `16:9` (desktop hero), `9:16` (mobile/vertical), `1:1` (card), or `21:9` (cinematic banner).
   - Duration & FPS: keep web hero loops and scroll-scrub clips **3–8 seconds** at **30 FPS** (24 FPS only for stylized narrative embeds).
   - Seamless loop needed? If yes, lock start and end framing (matching camera position + lighting state + neutral motion boundary).

2. **Separate Camera Trajectory from Subject Action**
   Never mash camera and subject verbs into one muddy sentence. Always output two distinct blocks:
   - **Camera Rig**: movement preset(s), axis combination, speed curve (`linear`, `ease-in-out`, `ramp-up`), start/end framing.
   - **Subject & Environment**: exact object/person action, physics cues (fabric, condensation, reflections, dust motes), and what stays locked/stationary.

3. **Fill the Director's Panel Spec**
   Produce this structured YAML/JSON block before writing the final provider prompt so the user can tweak a single knob without rewriting everything:

   ```yaml
   shot_id: hero_01
   placement: hero-loop
   mode: image-to-video # or text-to-video
   aspect_ratio: "16:9"
   duration_sec: 5
   fps: 30
   seamless_loop: true
   camera:
     preset: slow-push-in # from references/camera-presets.md
     secondary_axis: slight-orbit-right
     lens_mm: 35
     aperture: f/2.0
     speed_curve: ease-in-out
     stabilization: gimbal-locked
   lighting:
     style: soft-key-rim
     palette: ["#0B1020", "#22D3EE", "#F8FAFC"]
     time_of_day: studio-controlled
   subject_action: "Product glass bottle rotates 12 degrees while cool mist drifts slowly from left to right."
   background_motion: "Subtle caustic light shimmer on dark slate surface; horizon stays static."
   constraints:
     - "Zero text, logos, or watermarks rendered by the model (overlay crisp HTML text on the site)."
     - "Safe negative space on the left 40% for hero headline legibility."
   ```

4. **Compile into a clean provider prompt**
   Assemble the final prompt in strict order:
   `[Framing & Shot Type] + [Subject & Locked Action] + [Camera Preset & Speed Curve] + [Lens & Lighting] + [Environment & Atmosphere] + [Negative/Exclusion Constraints]`.

   - Prefer **image-to-video** when consistency matters (generate or supply a clean hero still frame first, then animate only the camera path and controlled motion).
   - Keep **negative space** explicitly reserved for website overlays (headlines, CTAs) and keep background contrast calm where text sits.

5. **Hand off cleanly**
   - For programmatic generation via Higgsfield API or server routes, continue with the `higgsfield-api-pipeline` skill.
   - For embedding, encoding, or scroll scrubbing on the website, continue with the `web-video-integration` skill.
   - If the user wants multi-clip timeline cutting, captions, music, and export inside InVideo, note that the companion `higgsfield-to-invideo` skill handles that handoff.
