# Happy Christmas — 3D Starry Christmas Eve Village

A studio-grade, single-screen interactive 3D Christmas Eve village built with Vite + Three.js and ready for Vercel deployment.

## Features

- **Post-Processing Bloom & GLSL Shaders**: Cinematic `UnrealBloomPass` glow on tree bulbs, cottage windows, streetlamps, moon, and fireworks, plus an animated Northern Lights (Aurora Borealis) shader and specular snow glitter.
- **Rich 3D Christmas Eve Village**: Snow-capped mountain horizon ring, reflective frozen pond with wooden footbridge, 5 snowy cottages with wreaths and puffing chimney smoke, cobblestone paths with pathway lanterns, swooping garland strands, and a hero Christmas tree with golden spiral tinsel and wrapped gifts.
- **Animated Santa & Reindeer Sleigh**: Articulated galloping reindeer, Rudolph's glowing red nose, golden reins, banking flight path, and golden stardust trail.
- **Polyphonic Holiday Audio**: Multi-voice Web Audio synthesizer with chords, bell melody, subtle winter breeze, and 3 selectable carols (*We Wish You a Merry Christmas*, *Silent Night*, *Jingle Bells*).
- **Camera Presets & Photo Mode**: Switch between *Village*, *Tree & Gifts*, *Follow Sleigh*, and *Frozen Pond* views, toggle *Quality: Bloom / Saver*, or hide the UI for Photo Mode.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Preview

```bash
npm run build
npm run preview
```

## Deploy to Vercel

Run `npx vercel` inside `christmas-webpage/` (Vercel automatically detects Vite, runs `npm run build`, and serves `dist/`), or connect your Git repository on [vercel.com/new](https://vercel.com/new).
