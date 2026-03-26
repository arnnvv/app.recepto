/**
 * AI Orb Lottie generator — used by the app.
 * Procedurally generates a beautiful 3D glass fluid orb animation from scratch.
 */

const ORB_CONFIG = {
  durationSeconds: 10, // 300 frames for a slow, fluid seamless loop
  frameRate: 30,
  themes: [
    // Theme 0 matched specifically to the vibrant Purple/Orange/Pink reference image
    { id: 0, name: "Apple AI", bg: "#ffebf5", c1: "#b665f5", c2: "#ff5b24", c3: "#ff7eb3" },
    { id: 1, name: "Golden Hour", bg: "#fff7ed", c1: "#f59e0b", c2: "#f97316", c3: "#fcd34d" },
    { id: 2, name: "Crystal Clear", bg: "#f8fafc", c1: "#94a3b8", c2: "#cbd5e1", c3: "#e2e8f0" },
    { id: 3, name: "Arctic Sky", bg: "#f0fdfa", c1: "#06b6d4", c2: "#3b82f6", c3: "#67e8f9" },
    { id: 4, name: "Lemon Sorbet", bg: "#fefce8", c1: "#facc15", c2: "#a3e635", c3: "#fde047" },
    { id: 5, name: "Coral Reef", bg: "#fff1f2", c1: "#f43f5e", c2: "#fb923c", c3: "#fda4af" },
    { id: 6, name: "Silver Mist", bg: "#f1f5f9", c1: "#64748b", c2: "#94a3b8", c3: "#cbd5e1" },
    { id: 7, name: "Aqua Marina", bg: "#ecfeff", c1: "#0ea5e9", c2: "#2dd4bf", c3: "#7dd3fc" },
    { id: 8, name: "Sage Garden", bg: "#f0fdf4", c1: "#22c55e", c2: "#84cc16", c3: "#86efac" },
    { id: 9, name: "Blush Nude", bg: "#fff1f2", c1: "#fda4af", c2: "#f9a8d4", c3: "#fecdd3" },
    { id: 10, name: "Starlight", bg: "#f5f3ff", c1: "#8b5cf6", c2: "#c084fc", c3: "#e9d5ff" },
  ],
};

// Converts standard hex to Lottie's 0-1 normalized color array
function hexToColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r, g, b, 1];
}

// Generates an AE-compatible Gaussian Blur effect
function createBlur(radius) {
  return {
    ty: 0,
    mn: "ADBE Gaussian Blur 2",
    nm: "Gaussian Blur",
    ix: 1,
    en: 1,
    ef: [
      { ty: 0, mn: "ADBE Gaussian Blur 2-0001", nm: "Blurriness", ix: 1, v: { a: 0, k: radius } },
      { ty: 7, mn: "ADBE Gaussian Blur 2-0002", nm: "Blur Dimensions", ix: 2, v: { a: 0, k: 1 } },
      { ty: 7, mn: "ADBE Gaussian Blur 2-0003", nm: "Repeat Edge Pixels", ix: 3, v: { a: 0, k: 1 } },
    ],
  };
}

// Creates an orbiting color blob to act as our fluid gradient mesh
function createAnimatedBlob(radius, offset, colorHex, durationFrames, reverse) {
  return {
    ty: "gr",
    it: [
      { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [radius * 2, radius * 2] } },
      { ty: "fl", c: { a: 0, k: hexToColor(colorHex) }, o: { a: 0, k: 100 } },
      {
        ty: "tr",
        p: { a: 0, k: [350, 350] }, // Comp center
        a: { a: 0, k: [offset, offset] }, // Offset anchor point to create orbit
        s: { a: 0, k: [100, 100] },
        r: {
          a: 1,
          k: [
            { o: { x: 0.167, y: 0.167 }, i: { x: 0.833, y: 0.833 }, s: [0], t: 0 },
            { s: [reverse ? -360 : 360], t: durationFrames },
          ],
        },
        o: { a: 0, k: 100 },
      },
    ],
  };
}

// Creates the sharp 3D glass reflections via Trim Paths
function createCrescent(radius, width, start, end, rotation, colorHex, opacity) {
  return {
    ty: "gr",
    it: [
      { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [radius * 2, radius * 2] } },
      {
        ty: "st",
        c: { a: 0, k: hexToColor(colorHex) },
        w: { a: 0, k: width },
        o: { a: 0, k: opacity },
        lc: 2, // Round cap
        lj: 2,
      },
      { ty: "tm", s: { a: 0, k: start }, e: { a: 0, k: end }, o: { a: 0, k: 0 }, m: 1 },
      {
        ty: "tr",
        p: { a: 0, k: [350, 350] },
        r: { a: 0, k: rotation },
        a: { a: 0, k: [0, 0] },
        s: { a: 0, k: [100, 100] },
        o: { a: 0, k: 100 },
      },
    ],
  };
}

// Compiles shapes into a standard Lottie layer
function createLayer(id, name, shapes, effect = null, trackMatte = null) {
  const layer = {
    ddd: 0,
    ind: id,
    ty: 4,
    nm: name,
    sr: 1,
    ks: {
      o: { a: 0, k: 100 },
      r: { a: 0, k: 0 },
      p: { a: 0, k: [0, 0, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    ip: 0,
    op: ORB_CONFIG.durationSeconds * ORB_CONFIG.frameRate,
    st: 0,
    bm: 0,
    shapes: shapes,
  };
  if (effect) layer.ef = [effect];
  if (trackMatte) layer.tt = trackMatte; // 1 = Alpha Matte
  return layer;
}

/**
 * @param {number} themeId - 0–10
 * @returns {object} Valid Lottie JSON data for lottie-react
 */
export function generateOrbLottie(themeId = 0) {
  const theme = ORB_CONFIG.themes[Math.max(0, Math.min(themeId, ORB_CONFIG.themes.length - 1))];
  const totalFrames = ORB_CONFIG.durationSeconds * ORB_CONFIG.frameRate; // 300 frames

  // 1. Fluid Inner Colors (Must be factors of 300 to loop seamlessly)
  const blobs = [
    createAnimatedBlob(320, 0, theme.bg, 300, false), // Background base
    createAnimatedBlob(300, 80, theme.c1, 300, false), // Dominant Left Blob (Purple)
    createAnimatedBlob(320, -100, theme.c2, 300, true), // Dominant Right Blob (Orange)
    createAnimatedBlob(280, 60, theme.c3, 150, false), // Top Highlighting Blob (Pink)
    createAnimatedBlob(220, -50, "#ffffff", 100, true), // Core central bright hot-spot
  ];

  // 2. Base Mask (Hides the messy boundaries of the heavily blurred blobs)
  const maskShapes = [
    {
      ty: "gr",
      it: [
        { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [500, 500] } },
        { ty: "fl", c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 } },
        {
          ty: "tr",
          p: { a: 0, k: [350, 350] },
          a: { a: 0, k: [0, 0] },
          s: { a: 0, k: [100, 100] },
          r: { a: 0, k: 0 },
          o: { a: 0, k: 100 },
        },
      ],
    },
  ];

  // 3. Top-Right Soft Surface Glare
  const softGlareShapes = [
    {
      ty: "gr",
      it: [
        { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [250, 150] } },
        { ty: "fl", c: { a: 0, k: hexToColor("#ffffff") }, o: { a: 0, k: 60 } },
        {
          ty: "tr",
          p: { a: 0, k: [420, 220] },
          r: { a: 0, k: -25 },
          a: { a: 0, k: [0, 0] },
          s: { a: 0, k: [100, 100] },
          o: { a: 0, k: 100 },
        },
      ],
    },
  ];

  // 4. Crisp Glass Highlight Reflections
  const highlightShapes = [
    createCrescent(249, 2, 0, 100, 0, "#ffffff", 20), // Very thin outer definition rim
    createCrescent(246, 14, 45, 85, 0, "#ffffff", 70), // Main thick left crescent
    createCrescent(247, 5, 50, 80, 0, "#ffffff", 100), // Extra bright inner core on left crescent
    createCrescent(247, 6, 15, 35, 0, "#ffffff", 40), // Subtle bottom-right bounce light
  ];

  return {
    v: "5.7.0",
    fr: ORB_CONFIG.frameRate,
    ip: 0,
    op: totalFrames,
    w: 700,
    h: 700,
    nm: `AI Orb - ${theme.name}`,
    ddd: 0,
    assets: [],
    layers: [
      createLayer(1, "Glass Highlights", highlightShapes),
      createLayer(2, "Soft Surface Glare", softGlareShapes, createBlur(20)),
      createLayer(3, "Orb Mask", maskShapes),

      // tt: 1 forces this layer to use the layer ABOVE it (Layer 3) as an Alpha Mask.
      // This crops the heavily blurred blobs perfectly into a sharp circle.
      // blobs.reverse() is used because Lottie draws the last array item at the bottom.
      createLayer(4, "Fluid Color Blobs", blobs.reverse(), createBlur(60), 1),
    ],
  };
}
