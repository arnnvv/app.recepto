/**
 * Ethereal Liquid AI Orb - Lottie Generator
 *
 * Features:
 * - Fluid/Liquid Gradient Simulation (via rotating overlapping shapes)
 * - Glass-morphism Light Reflections (Glossy Crescents)
 * - Breathing "Wobble" distortions to look organic, not mechanical
 * - Seamless 12s Loop (with a 2.4s pulse cycle synced perfectly)
 */

const ORB_CONFIG = {
  width: 200, // Internal 200x200 coordinate space for clean math
  height: 200,
  durationSeconds: 12,
  frameRate: 60,
  themes: [
    { id: 0, name: "Morning Dew", center: "#ffffff", mid: "#d1fae5", edge: "#a7f3d0" },
    { id: 1, name: "Golden Hour", center: "#ffffff", mid: "#ffedd5", edge: "#fed7aa" },
    { id: 2, name: "Crystal Clear", center: "#ffffff", mid: "#f1f5f9", edge: "#e2e8f0" },
    { id: 3, name: "Arctic Sky", center: "#ffffff", mid: "#cffafe", edge: "#a5f3fc" },
    { id: 4, name: "Lemon Sorbet", center: "#ffffff", mid: "#fef9c3", edge: "#fde047" },
    { id: 5, name: "Coral Reef", center: "#ffffff", mid: "#ffe4e6", edge: "#fda4af" },
    { id: 6, name: "Silver Mist", center: "#ffffff", mid: "#e2e8f0", edge: "#cbd5e1" },
    { id: 7, name: "Aqua Marina", center: "#ffffff", mid: "#e0f2fe", edge: "#7dd3fc" },
    { id: 8, name: "Sage Garden", center: "#ffffff", mid: "#dcfce7", edge: "#86efac" },
    { id: 9, name: "Blush Nude", center: "#ffffff", mid: "#ffe4e6", edge: "#fecdd3" },
    { id: 10, name: "Starlight", center: "#ffffff", mid: "#e0e7ff", edge: "#cbd5e1" },
  ],
};

// --- Helpers ---

function hexToLottieColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}

// Ease In-Out helper for organic scaling/wobble
const EASE_IO = { i: { x: [0.33], y: [0.33] }, o: { x: [0.66], y: [0.66] } };
// Linear easing for continuous seamless rotation
const LINEAR = { i: { x: [0.833], y: [0.833] }, o: { x: [0.167], y: [0.167] } };

/**
 * Generates an organic "Wobble" scale array over the 12 second loop
 * This makes the liquid blobs squish and stretch
 */
function generateWobbleKeyframes(totalFrames, offsetType) {
  const f = totalFrames;
  if (offsetType === 1) {
    return [
      { t: 0, s: [100, 100], ...EASE_IO },
      { t: f * 0.25, s: [115, 85], ...EASE_IO },
      { t: f * 0.5, s: [90, 110], ...EASE_IO },
      { t: f * 0.75, s: [110, 95], ...EASE_IO },
      { t: f, s: [100, 100] },
    ];
  } else {
    return [
      { t: 0, s: [100, 100], ...EASE_IO },
      { t: f * 0.33, s: [85, 115], ...EASE_IO },
      { t: f * 0.66, s: [120, 90], ...EASE_IO },
      { t: f, s: [100, 100] },
    ];
  }
}

/**
 * Generates exact 2.4s pulse keyframes (Syncs perfectly into 12s)
 */
function generatePulseKeyframes(totalFrames, minVal, maxVal) {
  const framesPerBeat = 2.4 * 60; // 144 frames
  const cycles = totalFrames / framesPerBeat;
  const keys = [];
  for (let i = 0; i <= cycles; i++) {
    const startFrame = i * framesPerBeat;
    const midFrame = startFrame + framesPerBeat / 2;
    keys.push({ t: startFrame, s: [minVal, minVal], ...EASE_IO });
    if (midFrame <= totalFrames) {
      keys.push({ t: midFrame, s: [maxVal, maxVal], ...EASE_IO });
    }
  }
  return keys;
}

/**
 * MAIN GENERATOR FUNCTION
 */
function generateEtherealOrbLottie(themeId = 0) {
  const theme = ORB_CONFIG.themes[Math.max(0, Math.min(themeId, ORB_CONFIG.themes.length - 1))];

  const cCenter = hexToLottieColor(theme.center); // Lightest/Base
  const cMid = hexToLottieColor(theme.mid); // Vibrant 1
  const cEdge = hexToLottieColor(theme.edge); // Vibrant 2

  const w = ORB_CONFIG.width;
  const h = ORB_CONFIG.height;
  const cx = w / 2;
  const cy = h / 2;
  const baseRadius = 80;
  const totalFrames = ORB_CONFIG.durationSeconds * ORB_CONFIG.frameRate;

  return {
    v: "5.7.0",
    fr: ORB_CONFIG.frameRate,
    ip: 0,
    op: totalFrames,
    w: w,
    h: h,
    nm: `Ethereal Fluid Orb - ${theme.name}`,
    ddd: 0,
    assets: [],
    layers: [
      // --- LAYER 1: Glass Highlights (Crescents) ---
      // Sits on top to give the bubble a 3D glossy shell
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: "Glass Highlights",
        sr: 1,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [cx, cy, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          // Top Left Sharp Crescent (Primary Light)
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [baseRadius * 1.85, baseRadius * 1.85] }, p: { a: 0, k: [0, 0] } },
              { ty: "st", c: { a: 0, k: [1, 1, 1] }, w: { a: 0, k: 5 }, lc: 2, o: { a: 0, k: 90 } },
              { ty: "tr", s: { a: 0, k: 12 }, e: { a: 0, k: 32 }, o: { a: 0, k: 0 }, m: 1 },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: -15 },
              },
            ],
          },
          // Bottom Right Soft Glow (Reflected Light)
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [baseRadius * 1.9, baseRadius * 1.9] }, p: { a: 0, k: [0, 0] } },
              { ty: "st", c: { a: 0, k: [1, 1, 1] }, w: { a: 0, k: 2.5 }, lc: 2, o: { a: 0, k: 40 } },
              { ty: "tr", s: { a: 0, k: 60 }, e: { a: 0, k: 80 }, o: { a: 0, k: 0 }, m: 1 },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
              },
            ],
          },
        ],
      },

      // --- LAYER 2: Clipping Mask for Liquid ---
      {
        ddd: 0,
        ind: 2,
        ty: 4,
        nm: "Orb Mask",
        sr: 1,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [cx, cy, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 1, k: generatePulseKeyframes(totalFrames, 98, 102) }, // Very subtle whole-orb breath
        },
        shapes: [
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [baseRadius * 2, baseRadius * 2] }, p: { a: 0, k: [0, 0] } },
              { ty: "fl", c: { a: 0, k: [1, 1, 1] } },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
              },
            ],
          },
        ],
      },

      // --- LAYER 3: The Fluid Container (Clipped by Layer 2) ---
      // tt: 1 sets the Alpha Matte to the layer above it
      {
        ddd: 0,
        ind: 3,
        ty: 4,
        nm: "Fluid Lava",
        tt: 1,
        sr: 1,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [0, 0, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          // Background Color Fill inside the orb
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [w * 1.5, h * 1.5] }, p: { a: 0, k: [0, 0] } },
              { ty: "fl", c: { a: 0, k: cCenter }, o: { a: 0, k: 100 } },
              {
                ty: "tr",
                p: { a: 0, k: [cx, cy] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
              },
            ],
          },
          // Blob 1: Sweeps the Edge color
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 1, k: generateWobbleKeyframes(totalFrames, 1) }, p: { a: 0, k: [-30, -20] } }, // Off-center
              { ty: "fl", c: { a: 0, k: cEdge }, o: { a: 0, k: 85 } },
              {
                ty: "tr",
                p: { a: 0, k: [cx, cy] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [140, 140] }, // Large blob
                r: {
                  a: 1,
                  k: [
                    { t: 0, s: [0], ...LINEAR },
                    { t: totalFrames, s: [360] },
                  ],
                }, // 1 clockwise rotation
              },
            ],
          },
          // Blob 2: Sweeps the Mid color (Counter-rotating)
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 1, k: generateWobbleKeyframes(totalFrames, 2) }, p: { a: 0, k: [25, 40] } },
              { ty: "fl", c: { a: 0, k: cMid }, o: { a: 0, k: 90 } },
              {
                ty: "tr",
                p: { a: 0, k: [cx, cy] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [160, 150] },
                r: {
                  a: 1,
                  k: [
                    { t: 0, s: [0], ...LINEAR },
                    { t: totalFrames, s: [-360] },
                  ],
                }, // Counter-rotation
              },
            ],
          },
          // Blob 3: Center highlight mix (Rotates fast)
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 1, k: generateWobbleKeyframes(totalFrames, 1) }, p: { a: 0, k: [15, -15] } },
              { ty: "fl", c: { a: 0, k: cCenter }, o: { a: 0, k: 60 } },
              {
                ty: "tr",
                p: { a: 0, k: [cx, cy] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [120, 120] },
                r: {
                  a: 1,
                  k: [
                    { t: 0, s: [0], ...LINEAR },
                    { t: totalFrames, s: [720] },
                  ],
                }, // 2 rotations
              },
            ],
          },
        ],
      },

      // --- LAYER 4: Outer Ethereal Glow/Aura ---
      {
        ddd: 0,
        ind: 4,
        ty: 4,
        nm: "Outer Aura",
        sr: 1,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [cx, cy, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 1, k: generatePulseKeyframes(totalFrames, 100, 115) }, // Main Pulse loop
        },
        shapes: [
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [baseRadius * 2.1, baseRadius * 2.1] }, p: { a: 0, k: [0, 0] } },
              { ty: "fl", c: { a: 0, k: cEdge }, o: { a: 0, k: 25 } },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
              },
            ],
          },
          {
            ty: "gr",
            it: [
              { ty: "el", s: { a: 0, k: [baseRadius * 2.4, baseRadius * 2.4] }, p: { a: 0, k: [0, 0] } },
              { ty: "fl", c: { a: 0, k: cMid }, o: { a: 0, k: 10 } },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
              },
            ],
          },
        ],
      },
    ],
  };
}

// Export handling
if (typeof module !== "undefined" && module.exports) {
  module.exports = { generateEtherealOrbLottie, ORB_CONFIG };
}

// When run via Node, print out a beautiful JSON file
if (typeof process !== "undefined" && process.argv?.[1]?.endsWith("orb-lottie-generator.js")) {
  console.log(JSON.stringify(generateEtherealOrbLottie(1), null, 2));
}
