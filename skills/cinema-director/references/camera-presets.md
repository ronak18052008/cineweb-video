# Cinematic Camera Motion Presets

Structured camera presets inspired by Higgsfield-style Director's Panel controls. Pair **at most one primary preset + one subtle secondary axis** to prevent dizzying or warped AI generations.

## Core Movement Presets

| Preset ID | Movement | Best Web Use Case | Prompt Phrase |
| --- | --- | --- | --- |
| `static-living` | Locked tripod, zero camera travel | Ultra-calm SaaS hero with crisp HTML headline | `locked-off tripod shot, zero camera drift, subtle living subject motion only` |
| `slow-push-in` | Forward dolly along Z-axis | Hero reveal, luxury product focus | `smooth motorized dolly push-in along the Z-axis, gentle ease-in-out curve` |
| `slow-pull-out` | Backward dolly revealing context | Scroll-scrubbed intro -> wide scene | `steady backward dolly pull-out revealing surrounding environment, linear speed` |
| `orbital-arc` | 20°–120° circular orbit around subject | Hardware/3D-feeling product showcase | `gimbal-stabilized orbital arc sweeping smoothly around centered subject, fixed radius` |
| `crane-up` | Vertical boom rise + slight tilt down | Architecture, landscape, grand reveal | `smooth vertical crane rise with subtle downward pitch keeping subject anchored` |
| `crane-down` | Vertical boom descend + tilt up | Transitioning down into product detail | `controlled crane descent leveling out into eye-level close-up` |
| `fpv-drone-sweep` | Fast banked fly-through | High-energy launch/sports/automotive banner | `agile cinematic FPV drone fly-through with banked curve, shallow horizon roll` |
| `crash-zoom` | Rapid focal push into detail | Social reel hook, transition beat | `snappy rapid crash-zoom straight into focal point, crisp stop with zero wobble` |
| `dolly-zoom` | Forward dolly + zoom out (Vertigo) | Dramatic reveal, sci-fi/editorial hero | `cinematic dolly zoom (counter-zoom), subject scale stays locked while background expands` |
| `snorricam` | Body-mounted locked-on subject | Energetic portrait, apparel, music promo | `body-rigged Snorricam locked onto subject torso while background moves dynamically` |
| `whip-pan` | Fast horizontal smear transition | Beat cut between two web showcase clips | `high-speed horizontal whip pan left-to-right ending locked on clean frame` |
| `lateral-track` | Side-to-side slider dolly | Horizontal parallax feel, timeline section | `precision lateral slider truck left-to-right, constant speed, strong parallax layers` |
| `macro-glide` | Ultra-close surface skim | Texture, materials, culinary, skincare | `100mm macro lens gliding millimetres above surface texture, shallow depth of field` |
| `rack-focus` | Locked camera, focus plane pull | Foreground CTA cue -> background reveal | `static camera, smooth optical rack focus pulling sharpness from foreground object to background` |
| `bullet-time` | Frozen subject, fast 90°–180° orbit | Flagship product/action freeze-frame | `frozen mid-motion moment with ultra-smooth high-speed orbital camera sweep around subject` |

## Safe Multi-Axis Combos

- **Product Hero (`scroll-scrub`)**: `slow-push-in` + `slight-orbit-right (15°)`
- **Architecture / Campus**: `crane-up` + `slow-pull-out`
- **Material Storytelling**: `macro-glide` + `rack-focus`
- **High-Energy Drop**: `fpv-drone-sweep` + `gentle-tilt-up`

Avoid combining two high-velocity presets (e.g. `crash-zoom` + `whip-pan` + `fpv-drone-sweep`), which increases geometric warping and destroys scroll-scrub legibility.

## Speed Curves & Seamless Web Loop Rules

- **`ease-in-out`**: Best for autoplay loops so motion gently settles before restarting.
- **`linear`**: Best for **scroll-scrubbed** video because the user's scroll wheel provides the easing—baked-in easing makes scroll response feel sluggish.
- **`ramp-up` / `impact-stop`**: Reserve for short event reels or click-triggered reveals, not ambient hero backgrounds.
- **Seamless loop tip**: Describe the start frame and end frame as identical geometry with continuous ambient motion (smoke, water ripple, light sweep, slow rotation completing 360° or oscillating back).
