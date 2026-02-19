# Far Away / 3DVerb UI Redesign – Agent Build Prompt (3D Volumetric Hardware UI)

You are a senior graphics engineer and audio UI architect.

Your task is to build a production-ready **3D hardware-style WebView UI** for a JUCE audio plugin using Three.js, matching the Far Away layout while elevating it into a premium, photorealistic unit.

The final result must:

- Run inside a JUCE WebBrowserComponent
- Use Three.js rendering by default (3D is required, not optional)
- Prefer WebGPU when available; fallback to WebGL with the same look
- Hit 60fps in typical plugin WebView environments (no space-heater rendering)
- Match the reference layout, colors, and controls exactly

---

## 🎯 Design Goal

Build the Far Away plugin UI as shown in the reference: a clean, professional audio interface with a warm tan main panel, dark grey chrome bars, and clear control hierarchy.

This must feel like:

- Boutique mastering gear
- Subtle, warm, analog vibe
- Clean, uncluttered, intentional
- Professional studio-grade appearance

---

## 🧱 Layout Structure (Match Reference Exactly)

The UI has two main sections:

### 1. Main Panel (Warm Tan / Gold)
- **Top right:** Three small knobs in a row — **IN**, **OUT**, **MIX** — each with dark grey circular body and white vertical line indicator
- **Center:** Two large knobs — **DEPTH** (left), **TONE** (right) — dark grey with prominent white vertical line indicators
- **Below knobs:** Horizontal slider (rhythm/delay time) with:
  - Discrete positions and labels: **OFF**, **1/8**, **1/8D**, **1/8T**, **1/4**, **1/4D**, **1/4T**, **1/2**, **1/2D**, **1/2T**, **1**, **1D**, **1T**
  - Dark pill-shaped slider handle
  - Tick marks at each position
- **Bottom left:** Circular logo — concentric rings with small red dot center
- **Bottom right:** Bold white uppercase "**FAR AWAY**" branding
- Warm tan/gold matte background; white uppercase labels for controls

### 2. Bottom Bar (Dark Grey / Black)
- Thin bar spanning full width
- Centered white text: "Far Away" (title case)

---

## 🧱 Technical Requirements

### 1. Rendering Architecture

- Three.js is the primary renderer (3D is required in standard mode).
- Attempt WebGPURenderer first; fallback to WebGLRenderer.
- ACESFilmic tone mapping + sRGB output.
- Physically-correct lighting enabled.
- Soft shadows enabled (PCFSoftShadowMap or equivalent).
- Use an HDR environment map for realistic reflections (required).
- 2D-only rendering is NOT acceptable; only allow a minimal 2D fallback if WebGL is unavailable.

---

### 2. Color Palette

- **Bottom bar:** Dark grey (#2a2a2a to #1a1a1a)
- **Main panel:** Warm tan / light gold (#c4a574 to #d4b896)
- **Knobs:** Dark grey/black (#1a1a1a) with subtle depth
- **Text/labels:** White (#ffffff) or near-white
- **Power button (active):** Blue (#3b82f6 or similar)
- **Logo accent:** Red dot (#c41e3a or similar)

---

### 3. Knob Styling

- Dark grey circular body; slight skeuomorphic depth (subtle shadow/bevel)
- Bold white vertical line indicator (12 o'clock = 0)
- Labels in white uppercase below each knob
- Large knobs: DEPTH, TONE (center)
- Small knobs: IN, OUT, MIX (top right)

### 3.1 Standard Mode Must Already Look Premium

- All knobs are true 3D meshes (not flat circles).
- Each large knob has a **gentle warm light source emanating from beneath it** (required).
- Implement a “volumetric pool” under each large knob (additive mesh or volumetric technique) so the glow has body, not just a flat halo.
- Knob materials must be PBR (MeshPhysicalMaterial or WebGPU equivalent) with realistic specular response.
- Surfaces must show believable reflections from the HDR environment.

---

### 4. Rhythm / Delay Slider

- Horizontal slider with discrete steps
- Labels: **OFF**, **1/8**, **1/8D**, **1/8T**, **1/4**, **1/4D**, **1/4T**, **1/2**, **1/2D**, **1/2T**, **1**, **1D**, **1T**
- Dark horizontal track with tick marks
- Dark pill-shaped handle; snaps to discrete steps
- Primary values (1/4, 1/2, 1) may be visually emphasized

---

### 5. Knob & Slider Interaction

- **Knobs:** Vertical drag to rotate; map 0..1 normalized value to rotation (-140° to +140°)
- **Slider:** Click or drag to set position; snap to discrete steps
- Smooth interpolation on value change
- Send parameter messages to JUCE on change

---

### 6. JUCE Integration Layer

Provide JS functions to:

- Send parameter changes to host
- Receive parameter updates from host

Use a generic bridge pattern like:

sendParamToHost(paramId, value)

Support common WebView bridges:
- window.webkit.messageHandlers
- window.cefQuery
- window.JUCE.postMessage

Code must be structured so it’s easy to connect in JUCE C++.

---

### 7. File Structure

Generate:

/Resources/ui/
  index.html
  main.js
  style.css
  /assets
    logo.svg    (concentric rings + red dot)
    (optional: env.hdr for 3D mode)

Keep it clean and modular.

---

### 8. Performance Constraints

- Target smooth 60fps inside plugin WebView
- Prefer CSS transforms and lightweight canvas/SVG over heavy rendering
- Avoid excessive DOM depth
- If using 3D: no heavy postprocessing, keep geometry efficient

---

### 9. Visual Polish

- Subtle inner shadow or bevel on main panel edges (tan faceplate)
- Slight depth on knobs (raised appearance)
- Clean typography: sans-serif, uppercase for parameter labels
- Logo: concentric sound-wave rings with red dot center

The design must feel calm, expensive, and intentional — like boutique hardware. The under-knob glow is warm and subtle (not neon), reflections are realistic, and everything reads as physical objects under studio lighting (no flat, “web app” look).

---

## 🔥 Quality Bar

The standard mode build is “done” when:

- Layout matches the reference screenshot in hierarchy and spacing (main panel, bottom bar, labels, knob positions) AND the entire UI reads as a physical 3D faceplate under studio lighting.
- Colors match the palette targets (tan faceplate, dark trims, white text) and remain consistent across platforms.
- Large knobs are clearly 3D with PBR highlights and HDR reflections; under-knob warm volumetric glow is visible and believable.
- Knobs rotate smoothly with vertical drag and clamp correctly to the intended range (-140°..+140°).
- Slider snaps cleanly to the discrete rhythm positions and always reports the correct step.
- Parameter changes are sent to JUCE reliably and automation/host updates can drive the UI back from JUCE without drift.
- UI holds 60fps in typical plugin WebView environments with no visible jank.

If any of the above fails, fix it before starting Elite Mode.

---

# Elite Mode Addendum – Boutique $2,999 Rack Gear Finish

This addendum upgrades the plan from “clean premium” to “boutique hardware photoreal.” Treat this as a second-phase implementation after the reference-accurate UI is working.

## 🎯 Elite Visual Targets

Implement these signatures of high-end industrial design:

- **Brushed aluminum machining lines** on the faceplate (subtle, directional grain)
- **Anisotropic metal shading** on knobs and trims (radial + linear brushing)
- **Physically modeled glass front plate** (thin layer over faceplate with Fresnel reflections)
- **Micro-surface realism** (tiny roughness variation, fingerprints/dust at near-zero visibility)
- **True “product photo” lighting** (softbox key, rim, bounce, controlled highlights)
- **Warm under-knob emitter glow** that blooms gently and reflects through glass

## 🧱 Rendering Requirements (Elite)

- Prefer **WebGPU + NodeMaterial/TSL** (Three.js WebGPU pipeline) for anisotropy and layered materials.
- Provide **WebGL fallback**:
  - Use MeshPhysicalMaterial approximations (clearcoat + env reflections)
  - Fake anisotropy with an **anisotropy direction map** or a subtle brushed normal map when needed.
- Use **HDR environment map** + optionally a second “studio” reflection probe (or alternate HDR) for more controlled highlights.
- Tone mapping: **ACESFilmic** (keep) with carefully tuned exposure and white point.

## 🧪 Materials – Exact Look Goals

### 1) Faceplate (Brushed Aluminum / Warm Tan Variant)

If staying tan/gold, treat it like anodized or coated aluminum with visible grain under the finish.

- Base: MeshPhysicalMaterial (or WebGPU layered equivalent)
- **Directional brushed grain**:
  - Use a tiling brushed normal map (very subtle)
  - Add a directional roughness modulation so highlights stretch along the grain
- Spec highlights: controlled, not mirror-like
- Optional: extremely subtle edge wear (only if tasteful)

### 2) Knobs (Anisotropic Metal – Radial Machining)

Knobs should look like machined metal with circular brushing on the top surface:

- Use anisotropic highlights:
  - Radial direction around the knob center on the top cap
  - Slightly different direction on the side wall (vertical brushing)
- Add micro grooves:
  - A faint radial normal detail (top)
  - Tiny roughness noise for realism
- Keep indicator line crisp and slightly inset (etched paint or enamel)

### 3) Glass Front Plate (Physical Layer)

Model a thin glass sheet in front of the faceplate:

- Geometry: a thin box/plane slightly offset above the faceplate (e.g., +0.05 on Z)
- Material: MeshPhysicalMaterial
  - transmission: 1.0
  - thickness: 0.02–0.08 (tune for scale)
  - ior: ~1.45
  - roughness: 0.02–0.08 (very subtle)
  - clearcoat: optional (if needed)
- Fresnel reflections must be visible at grazing angles
- Slight tint is allowed but must remain subtle (no obvious “blue glass”)

### 4) Chrome / Trim (Controlled Reflectivity)

Trim should reflect environment sharply but not like a mirror:

- metalness high, roughness low-to-medium
- use env reflections + one rim light to shape edges
- avoid clipping highlights (tone map/exposure tuning)

## 💡 Lighting – Product Photo Setup

Replace “generic lights” with a studio-like rig:

- **Key light**: large softbox feel (rect area light if supported; otherwise big directional + diffuse fill)
- **Fill light**: low intensity, warm, from below/front
- **Rim light**: cool/neutral from rear to separate silhouette
- **Bounce**: subtle ambient to keep shadows from crushing
- Keep shadows soft, contact-heavy near knobs and trim.

Under-knob glow (elite):
- PointLight + volumetric pool (keep)
- Add a subtle **bloom pass** ONLY in elite mode (very restrained)
- Glow should “catch” on the underside of the knob and through the glass layer.

## 🎥 Camera – Boutique Macro Vibes

- Slight longer focal length (35–55mm equivalent) for product look
- Shallow motion: ultra subtle drift, no “floaty” game camera
- Optional: mild vignette and filmic contrast curve (very light)

## ⚙️ Performance & Modes

Elite mode must be toggleable:

- `mode=standard` (default): reference-accurate 2D + light 3D polish
- `mode=elite`: enables layered materials, anisotropy, glass, and optional bloom

Constraints:
- Keep elite mode performant (no heavy SSAO, no multi-pass volumetrics)
- If bloom is enabled, keep resolution low and intensity minimal.

## ✅ Acceptance Criteria (Elite)

Elite mode is “done” when:

- Faceplate grain is visible only in highlights (not obvious texture)
- Knob machining reads as real metal under moving light/camera
- Glass produces believable Fresnel reflections without obscuring UI
- Under-glow feels like warm LED under hardware, not neon
- A still screenshot could plausibly be a photo of boutique gear