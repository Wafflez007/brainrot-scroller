# BRAINROT SCROLLER // TERMINAL FEED

An infinite, TikTok-style, retro CRT cyber-rot meme scroller powered by **100% in-browser AI** (`@xenova/transformers` Web Worker) with escalating deep-fry canvas shaders, live IQ decay telemetry, optional **Smile-to-Survive** webcam tracking (`@mediapipe/tasks-vision`), audio/TTS controls, custom photo injection, and a persistent Saved Vault.

## Features

- **100% Client-Side Neural AI + Instant Warmup Engine**
  - Preloads `Xenova/vit-gpt2-image-captioning` (vision) and `Xenova/distilgpt2` (text) inside a persistent Web Worker with a live download progress bar on the entry screen.
  - Caches vision descriptions per image so repeated templates skip redundant vision inference.
  - Serves instant procedural brainrot captions immediately while models download (or offline), keeping a 3-meme prefetch buffer ahead of your scroll.
  - Rotates across multiple meme formats (`POV`, `WHEN`, `NOBODY / ME`, `BRO REALLY`, `LIVE REACTION`, `ME AT 3AM`).
- **TikTok/Reels-Style Vertical Snap Feed & Progressive Chaos**
  - Full-viewport vertical scroll-snap feed (`100dvh`) with live **IQ Decay Counter**, **Rot Meter (0–100%)**, and **Rot Tiers** (`NORMIE` → `CHRONICALLY ONLINE` → `TERMINAL ROT` → `LOBOTOMY CORE` → `SINGULARITY`).
  - Manual **Chaos Override** slider (`AUTO` vs `0–100%`) plus a **Safe Mode** toggle (with automatic `prefers-reduced-motion` detection) to disable flashing, rainbow, and shake animations.
- **Optional Smile-to-Survive Webcam Mode (`CAM`)**
  - Toggle on webcam face-blendshape tracking (`FaceTracker.jsx` via MediaPipe) from the HUD to activate Brain Integrity survival mode: keep smiling to regenerate integrity or risk triggering the `FATAL EXCEPTION 0xBRAINROT` BSOD screen (with instant reboot).
- **Baked-In Canvas 2D Distortion Shaders**
  - Real-time distortion effects baked directly into exported PNGs: Deep-Fry contrast/saturation burn, RGB Chromatic Aberration split, JPEG Crust pixelation, CRT scanlines, and `Anton` / `VT323` meme fonts.
  - Automatic `document.fonts.ready` synchronization and CORS-safe local fallback when drawing external images.
- **Flexible Image Sources**
  - Smart non-repeating Fisher-Yates shuffle over **20 local memes** (`public/memes/1.jpg`–`20.jpg`).
  - **Custom Photo Upload** via the `ADD` button or drag-and-drop onto the feed.
  - Optional **Online Meme Templates (`WEB`)** toggle pulling public templates from Imgflip with automatic offline/CORS fallback.
- **Audio Mixer & Browser TTS**
  - Non-repeating sound effect playback over **10 local audio clips** (`public/sounds/1.mp3`–`10.mp3`) with persisted mute & volume controls.
  - Optional **Web Speech TTS** voiceover whose pitch/rate subtly escalates with your Rot Level and cancels cleanly when scrolling.
- **Interactive Actions, Remix Studio & Saved Vault**
  - Side action rail on every card: **Save to Vault** (`localStorage` persistence with quota guard), **Download PNG**, **Copy Image to Clipboard**, **Reroll** caption & shaders in-place, and **Remix Studio** (`REMIX_STUDIO.EXE`) for live caption/font/shader editing and presets (`CLEAN`, `CRT GLITCH`, `MAX DEEP-FRY`).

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

## Quick Start

**Prerequisites:** Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run lint      # Run ESLint across the project
npm run build     # Build production bundle to dist/
npm run preview   # Preview the production build locally
```

> **Windows tip:** If your parent folder path contains `&`, npm's `.cmd` shims may fail in `cmd.exe`. Run Vite or ESLint directly via Node instead:
> ```powershell
> node node_modules/vite/bin/vite.js
> node node_modules/eslint/bin/eslint.js .
> ```

## Project Structure

```text
brainrot-scroller/
├── index.html                  # App entry & Google Fonts (Anton, VT323)
├── public/
│   ├── memes/                  # Local meme images (1.jpg – 20.jpg)
│   └── sounds/                 # Sound effects (1.mp3 – 10.mp3)
└── src/
    ├── App.jsx                 # Snap feed shell, worker queue, prefetching, Smile Survival & shortcuts
    ├── MemeCanvas.jsx          # 600×600 Canvas 2D renderer & distortion shaders
    ├── FaceTracker.jsx         # Optional MediaPipe webcam smile-tracking survival sensor
    ├── worker.js               # Persistent Web Worker (ViT-GPT2 + DistilGPT2 + vision cache)
    ├── Brainrot.css            # Retro CRT cyber-rot styles & motion-safe animations
    ├── index.css               # Base reset
    ├── components/
    │   ├── EntryScreen.jsx     # Terminal boot screen with live AI preload bar
    │   ├── HudHeader.jsx       # IQ decay, Rot meter, audio/chaos/cam/source controls
    │   ├── MemeCard.jsx        # Full-viewport snap card & side action rail
    │   ├── RemixModal.jsx      # Live caption & shader editor modal
    │   ├── SavedVault.jsx      # Persistent localStorage Vault slide-over drawer
    │   └── Icons.jsx           # Lightweight inline SVG icons
    └── utils/
        ├── rotEngine.js        # IQ decay, Rot tiers & chaos profile generator
        ├── warmupCaptions.js   # Instant procedural caption engine
        ├── imagePool.js        # Local shuffle deck, uploads & Imgflip templates
        ├── audioEngine.js      # Non-repeating SFX deck & Web Speech TTS
        └── vaultStorage.js     # localStorage persistence for Vault & preferences
```

## Customization

- **Add more local memes:** Drop numbered `.jpg` files into `public/memes/` and update `TOTAL_LOCAL_IMAGES` in `src/utils/imagePool.js`.
- **Add more sound effects:** Drop numbered `.mp3` files into `public/sounds/` and update `TOTAL_SOUNDS` in `src/utils/audioEngine.js`.

## Tech Stack

- **React 19** + **Vite 7**
- **`@xenova/transformers`** (in-browser Web Worker ML pipeline)
- **`@mediapipe/tasks-vision`** (optional webcam smile-tracking survival mode)
- **HTML5 Canvas 2D**, **Web Speech API**, **Clipboard API**, **IntersectionObserver**, and pure modular CSS

## Contributing

Issues and pull requests are welcome! Please keep changes focused and verify with `npm run lint` and `npm run build` before opening a PR.
