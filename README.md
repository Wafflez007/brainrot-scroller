# BRAINROT SCROLLER // TERMINAL FEED

An infinite, TikTok-style, retro CRT cyber-rot meme scroller powered by **100% in-browser AI** (`@xenova/transformers` Web Worker) with escalating deep-fry canvas shaders, live IQ decay telemetry, audio/TTS controls, custom photo injection, and a persistent Saved Vault.

## Features

- **100% Client-Side Neural AI + Instant Warmup Engine**
  - Preloads `Xenova/vit-gpt2-image-captioning` (vision) and `Xenova/distilgpt2` (text) in a persistent Web Worker with a live download progress bar.
  - Caches vision descriptions per image so repeated templates skip redundant vision inference.
  - Serves instant procedural brainrot captions right away while models download (or offline), and keeps a 3-meme prefetch buffer ahead of your scroll.
  - Rotates across multiple meme formats (`POV`, `WHEN`, `NOBODY / ME`, `BRO REALLY`, `ME AT 3AM`).
- **TikTok/Reels-Style Vertical Snap Feed & Progressive Chaos**
  - Full-viewport vertical scroll-snap feed with live **IQ Decay Counter**, **Rot Meter (0–100%)**, and **Rot Tiers** (`NORMIE` → `CHRONICALLY ONLINE` → `TERMINAL ROT` → `LOBOTOMY CORE` → `SINGULARITY`).
  - Manual **Chaos Override** slider (`AUTO` vs `0–100%`) plus a **Safe Mode** toggle (and automatic `prefers-reduced-motion` detection) to disable harsh flashing/shaking animations.
- **Baked-In Canvas Distortion Shaders**
  - Real-time Canvas 2D effects included in exported PNGs: Deep-Fry contrast/saturation burn, RGB Chromatic Aberration split, JPEG Crust pixelation, CRT scanlines, and `Anton` / `VT323` meme fonts.
- **Flexible Image Sources**
  - Smart non-repeating Fisher-Yates shuffle over local memes (`public/memes/1.jpg`–`7.jpg`).
  - **Custom Photo Upload** via the `ADD` button or drag-and-drop onto the feed.
  - Optional **Online Meme Templates (`WEB`)** toggle pulling public templates from Imgflip with automatic CORS-safe local fallback.
- **Audio Mixer & Browser TTS**
  - Non-repeating sound effect playback (`public/sounds/1.mp3`–`4.mp3`) with mute & volume slider.
  - Optional **Web Speech TTS** voiceover whose pitch/rate subtly escalates with your Rot Level.
- **Interactive Actions, Remix Studio & Saved Vault**
  - **Save to Vault** (`localStorage` persistence with quota guard), **Download PNG**, **Copy Image to Clipboard**, **Reroll** in-place, and a live **Remix Studio** modal to edit captions, fonts, and distortion sliders.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `↓` / `J` / `Space` | Next meme |
| `↑` / `K` | Previous meme |
| `M` | Mute / Unmute audio |
| `T` | Toggle Browser TTS voiceover |
| `S` | Save / Remove current meme from Vault |
| `D` | Download current meme as PNG |
| `R` | Reroll caption & shaders on current meme |
| `Esc` | Close Remix Studio or Saved Vault |

## Local Development

```bash
npm install
npm run dev
```

Build for production & lint:

```bash
npm run lint
npm run build
```

## Tech Stack

- **React 19** + **Vite 7**
- **`@xenova/transformers`** (in-browser Web Worker ML pipeline)
- **HTML5 Canvas 2D**, **Web Speech API**, **Clipboard API**, **IntersectionObserver**, and pure modular CSS
