/**
 * AI Orb Lottie generator — used by the app. Generates valid Lottie JSON by theme id.
 * Standalone copy for animators: see project root orb-animation-spec.js
 */

const ORB_CONFIG = {
  width: 64,
  height: 64,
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

function hexToLottieColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}

function createGradientData(c1, c2, c3) {
  return {
    p: 3,
    k: [0, ...c1, 0.45, ...c2, 1, ...c3],
  };
}

function generatePulseKeyframes(totalFrames) {
  const framesPerBeat = 2.4 * 60;
  const cycles = totalFrames / framesPerBeat;
  const keys = [];
  for (let i = 0; i <= cycles; i++) {
    const startFrame = i * framesPerBeat;
    const midFrame = startFrame + framesPerBeat / 2;
    const endFrame = startFrame + framesPerBeat;
    if (startFrame > totalFrames) break;
    keys.push({
      t: startFrame,
      s: [100, 100],
      i: { x: [0.833, 0.833], y: [0.833, 0.833] },
      o: { x: [0.167, 0.167], y: [0.167, 0.167] },
    });
    if (midFrame <= totalFrames) {
      keys.push({
        t: midFrame,
        s: [115, 115],
        i: { x: [0.833, 0.833], y: [0.833, 0.833] },
        o: { x: [0.167, 0.167], y: [0.167, 0.167] },
      });
    }
    if (endFrame <= totalFrames) {
      keys.push({
        t: endFrame,
        s: [100, 100],
        i: { x: [0.833, 0.833], y: [0.833, 0.833] },
        o: { x: [0.167, 0.167], y: [0.167, 0.167] },
      });
    }
  }
  return keys;
}

/**
 * @param {number} themeId - 0–10, matches getTemplateOrbThemeId(templateName)
 * @returns {object} Lottie animation data for lottie-react
 */
export function generateOrbLottie(themeId = 0) {
  const theme = ORB_CONFIG.themes[Math.max(0, Math.min(themeId, ORB_CONFIG.themes.length - 1))];
  const cCenter = hexToLottieColor(theme.center);
  const cMid = hexToLottieColor(theme.mid);
  const cEdge = hexToLottieColor(theme.edge);
  const w = ORB_CONFIG.width;
  const h = ORB_CONFIG.height;
  const totalFrames = ORB_CONFIG.durationSeconds * ORB_CONFIG.frameRate;
  const pulseKeys = generatePulseKeyframes(totalFrames);

  return {
    v: "5.7.0",
    fr: ORB_CONFIG.frameRate,
    ip: 0,
    op: totalFrames,
    w,
    h,
    nm: `AI Orb - ${theme.name}`,
    ddd: 0,
    assets: [],
    layers: [
      // Outer gradient ring – slow 2D-style orbit, inspired by AI_ORB main ring
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: "Outer Ring",
        sr: 1,
        ks: {
          o: { a: 0, k: 40, ix: 11 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [0] },
              { t: totalFrames, s: [360] },
            ],
            ix: 10,
          },
          p: { a: 0, k: [w / 2, h / 2, 0], ix: 2 },
          a: { a: 0, k: [0, 0, 0], ix: 1 },
          s: { a: 0, k: [100, 100, 100], ix: 6 },
        },
        shapes: [
          {
            ty: "gr",
            it: [
              {
                ty: "el",
                s: { a: 0, k: [w * 0.9, h * 0.9] },
                p: { a: 0, k: [0, 0] },
              },
              {
                // Gradient stroke similar in spirit to AI_ORB's outer ring
                ty: "gs",
                o: { a: 0, k: 100 },
                t: 2,
                s: { a: 0, k: [-w / 2, 0] },
                e: { a: 0, k: [w / 2, 0] },
                g: createGradientData(cMid, cEdge, cMid),
                w: { a: 0, k: 1 },
                lc: 1,
                lj: 1,
                ml: 4,
              },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0], ix: 2 },
                a: { a: 0, k: [0, 0], ix: 1 },
                s: { a: 0, k: [100, 100], ix: 3 },
                r: { a: 0, k: 0, ix: 6 },
                o: { a: 0, k: 100, ix: 7 },
                sk: { a: 0, k: 0, ix: 4 },
                sa: { a: 0, k: 0, ix: 5 },
              },
            ],
          },
        ],
      },
      // Soft highlight band – simplified version of AI_ORB's sweeping light
      {
        ddd: 0,
        ind: 2,
        ty: 4,
        nm: "Gloss",
        sr: 1,
        ks: {
          o: { a: 0, k: 60, ix: 11 },
          r: { a: 0, k: -45, ix: 10 },
          p: { a: 0, k: [w / 2, h / 2, 0], ix: 2 },
          a: { a: 0, k: [0, 0, 0], ix: 1 },
          s: { a: 1, k: pulseKeys, ix: 6 },
        },
        shapes: [
          {
            ty: "gr",
            it: [
              {
                // Slightly squashed ellipse for a 2D highlight strip
                ty: "el",
                s: { a: 0, k: [w * 0.8, h * 0.6] },
                p: { a: 0, k: [0, 0] },
              },
              {
                ty: "gf",
                o: { a: 0, k: 100 },
                t: 1,
                // Vertical sweep similar to the reference band
                s: { a: 0, k: [0, -h * 0.4] },
                e: { a: 0, k: [0, h * 0.4] },
                g: createGradientData(cCenter, cMid, cEdge),
              },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0], ix: 2 },
                a: { a: 0, k: [0, 0], ix: 1 },
                s: { a: 0, k: [90, 90], ix: 3 },
                r: { a: 0, k: 0, ix: 6 },
                o: { a: 0, k: 100, ix: 7 },
                sk: { a: 0, k: 0, ix: 4 },
                sa: { a: 0, k: 0, ix: 5 },
              },
            ],
          },
        ],
      },
      // Core orb – radial gradient similar to AI_ORB main bubble, with gentle counter-rotation
      {
        ddd: 0,
        ind: 3,
        ty: 4,
        nm: "Core",
        sr: 1,
        ks: {
          o: { a: 0, k: 100, ix: 11 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [0] },
              { t: totalFrames, s: [-360] },
            ],
            ix: 10,
          },
          p: { a: 0, k: [w / 2, h / 2, 0], ix: 2 },
          a: { a: 0, k: [0, 0, 0], ix: 1 },
          s: { a: 1, k: pulseKeys, ix: 6 },
        },
        shapes: [
          {
            ty: "gr",
            it: [
              {
                ty: "el",
                s: { a: 0, k: [w * 0.82, h * 0.82] },
                p: { a: 0, k: [0, 0] },
              },
              {
                ty: "gf",
                o: { a: 0, k: 100 },
                t: 1,
                s: { a: 0, k: [0, 0] },
                e: { a: 0, k: [w / 2, h / 2] },
                g: createGradientData(cCenter, cMid, cEdge),
              },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0], ix: 2 },
                a: { a: 0, k: [0, 0], ix: 1 },
                s: { a: 0, k: [100, 100], ix: 3 },
                r: { a: 0, k: 0, ix: 6 },
                o: { a: 0, k: 100, ix: 7 },
                sk: { a: 0, k: 0, ix: 4 },
                sa: { a: 0, k: 0, ix: 5 },
              },
            ],
          },
        ],
      },
      // Soft outer glow – subtle 2D halo using theme edge colors
      {
        ddd: 0,
        ind: 4,
        ty: 4,
        nm: "Glow",
        sr: 1,
        ks: {
          o: { a: 0, k: 50, ix: 11 },
          r: { a: 0, k: 0, ix: 10 },
          p: { a: 0, k: [w / 2, h / 2, 0], ix: 2 },
          a: { a: 0, k: [0, 0, 0], ix: 1 },
          s: {
            a: 1,
            k: pulseKeys.map((k) => ({ ...k, s: [k.s[0] * 1.2, k.s[1] * 1.2] })),
            ix: 6,
          },
        },
        shapes: [
          {
            ty: "gr",
            it: [
              {
                ty: "el",
                s: { a: 0, k: [w * 0.95, h * 0.95] },
                p: { a: 0, k: [0, 0] },
              },
              {
                ty: "gf",
                o: { a: 0, k: 100 },
                t: 1,
                s: { a: 0, k: [0, 0] },
                e: { a: 0, k: [w / 1.4, h / 1.4] },
                g: createGradientData(cMid, cEdge, cEdge),
              },
              {
                ty: "tr",
                p: { a: 0, k: [0, 0], ix: 2 },
                a: { a: 0, k: [0, 0], ix: 1 },
                s: { a: 0, k: [100, 100], ix: 3 },
                r: { a: 0, k: 0, ix: 6 },
                o: { a: 0, k: 100, ix: 7 },
                sk: { a: 0, k: 0, ix: 4 },
                sa: { a: 0, k: 0, ix: 5 },
              },
            ],
          },
        ],
      },
    ],
  };
}
