/**
 * Simple hash function to generate consistent values from a string
 * @param str - String to hash
 * @returns Positive integer hash value
 */
const hashCode = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
};

// CSS Gradient Patterns mimicking soft, airy bubble/gradient wallpapers
// Much lighter, cleaner, and with "floating" orbs

// 1. Morning Dew (Light Mint/Teal/Lime)
const Background1 = `
  radial-gradient(circle at 20% 20%, hsla(160, 70%, 94%, 1) 0%, transparent 30%),
  radial-gradient(circle at 80% 70%, hsla(180, 70%, 95%, 1) 0%, transparent 30%),
  radial-gradient(circle at 40% 90%, hsla(140, 70%, 96%, 1) 0%, transparent 40%),
  linear-gradient(120deg, #ffffff 0%, #f0fdf4 100%)
`;
const Orb1 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #d1fae5 20%, #a7f3d0 100%)`;

// 2. Golden Hour (Light Peach/Orange/Yellow)
const Background2 = `
  radial-gradient(circle at 10% 90%, hsla(35, 90%, 94%, 1) 0%, transparent 35%),
  radial-gradient(circle at 90% 20%, hsla(15, 90%, 96%, 1) 0%, transparent 30%),
  radial-gradient(circle at 50% 50%, hsla(50, 90%, 96%, 1) 0%, transparent 40%),
  linear-gradient(120deg, #ffffff 0%, #fff7ed 100%)
`;
const Orb2 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #ffedd5 20%, #fed7aa 100%)`;

// 3. Crystal Clear (Light Blue/Grey/White - Neutral)
const Background3 = `
  radial-gradient(circle at 10% 10%, hsla(210, 60%, 96%, 1) 0%, transparent 40%),
  radial-gradient(circle at 90% 90%, hsla(220, 60%, 97%, 1) 0%, transparent 40%),
  radial-gradient(circle at 50% 50%, hsla(200, 50%, 98%, 1) 0%, transparent 50%),
  linear-gradient(120deg, #ffffff 0%, #f8fafc 100%)
`;
const Orb3 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #f1f5f9 20%, #e2e8f0 100%)`;

// 4. Arctic Sky (Pale Cyan/Ice Blue)
const Background4 = `
  radial-gradient(circle at 20% 80%, hsla(190, 70%, 95%, 1) 0%, transparent 30%),
  radial-gradient(circle at 80% 20%, hsla(200, 70%, 96%, 1) 0%, transparent 30%),
  radial-gradient(circle at 50% 50%, hsla(180, 60%, 97%, 1) 0%, transparent 40%),
  linear-gradient(120deg, #ffffff 0%, #ecfeff 100%)
`;
const Orb4 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #cffafe 20%, #a5f3fc 100%)`;

// 5. Lemon Sorbet (Pale Yellow/Lime)
const Background5 = `
  radial-gradient(circle at 10% 20%, hsla(60, 80%, 94%, 1) 0%, transparent 35%),
  radial-gradient(circle at 90% 80%, hsla(80, 70%, 95%, 1) 0%, transparent 35%),
  radial-gradient(circle at 40% 60%, hsla(50, 80%, 96%, 1) 0%, transparent 40%),
  linear-gradient(135deg, #ffffff 0%, #fefce8 100%)
`;
const Orb5 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #fef9c3 20%, #fde047 100%)`;

// 6. Coral Reef (Soft Coral/Apricot)
const Background6 = `
  radial-gradient(circle at 30% 30%, hsla(10, 80%, 96%, 1) 0%, transparent 35%),
  radial-gradient(circle at 70% 70%, hsla(350, 70%, 97%, 1) 0%, transparent 35%),
  radial-gradient(circle at 50% 50%, hsla(20, 80%, 97%, 1) 0%, transparent 45%),
  linear-gradient(120deg, #ffffff 0%, #fff1f2 100%)
`;
const Orb6 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #ffe4e6 20%, #fda4af 100%)`;

// 7. Silver Mist (Light Grey/Cool Tone)
const Background7 = `
  radial-gradient(circle at 20% 50%, hsla(220, 20%, 95%, 1) 0%, transparent 40%),
  radial-gradient(circle at 80% 50%, hsla(240, 20%, 96%, 1) 0%, transparent 40%),
  radial-gradient(circle at 50% 10%, hsla(210, 30%, 97%, 1) 0%, transparent 50%),
  linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)
`;
const Orb7 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #e2e8f0 20%, #cbd5e1 100%)`;

// 8. Aqua Marina (Soft Turquoise/Teal)
const Background8 = `
  radial-gradient(circle at 15% 85%, hsla(170, 70%, 94%, 1) 0%, transparent 35%),
  radial-gradient(circle at 85% 15%, hsla(180, 70%, 95%, 1) 0%, transparent 35%),
  radial-gradient(circle at 50% 50%, hsla(160, 60%, 97%, 1) 0%, transparent 45%),
  linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)
`;
const Orb8 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #e0f2fe 20%, #7dd3fc 100%)`;

// 9. Sage Garden (Pale Green/Earth)
const Background9 = `
  radial-gradient(circle at 20% 20%, hsla(100, 40%, 94%, 1) 0%, transparent 35%),
  radial-gradient(circle at 80% 80%, hsla(120, 40%, 95%, 1) 0%, transparent 35%),
  radial-gradient(circle at 50% 50%, hsla(90, 40%, 96%, 1) 0%, transparent 45%),
  linear-gradient(135deg, #ffffff 0%, #f2f7f4 100%)
`;
const Orb9 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #dcfce7 20%, #86efac 100%)`;

// 10. Blush Nude (Pale Pink/Beige)
const Background10 = `
  radial-gradient(circle at 10% 90%, hsla(20, 50%, 96%, 1) 0%, transparent 35%),
  radial-gradient(circle at 90% 10%, hsla(10, 60%, 97%, 1) 0%, transparent 35%),
  radial-gradient(circle at 50% 50%, hsla(30, 40%, 96%, 1) 0%, transparent 45%),
  linear-gradient(120deg, #ffffff 0%, #fff8f6 100%)
`;
const Orb10 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #ffe4e6 20%, #fecdd3 100%)`;

// 11. Starlight (Pale Indigo/Silver)
const Background11 = `
  radial-gradient(circle at 25% 25%, hsla(240, 40%, 96%, 1) 0%, transparent 35%),
  radial-gradient(circle at 75% 75%, hsla(210, 40%, 96%, 1) 0%, transparent 35%),
  radial-gradient(circle at 50% 50%, hsla(225, 30%, 97%, 1) 0%, transparent 45%),
  linear-gradient(135deg, #ffffff 0%, #f5f6fa 100%)
`;
const Orb11 = `radial-gradient(circle at 30% 30%, #ffffff 0%, #e0e7ff 20%, #cbd5e1 100%)`;

const backgrounds = [
  Background1,
  Background2,
  Background3,
  Background4,
  Background5,
  Background6,
  Background7,
  Background8,
  Background9,
  Background10,
  Background11,
];

const orbs = [Orb1, Orb2, Orb3, Orb4, Orb5, Orb6, Orb7, Orb8, Orb9, Orb10, Orb11];

const getIndex = (templateName: string): number => {
  if (!templateName) return 0;

  const nameLower = templateName.toLowerCase();

  // Keyword-based mapping (indices 0–10)
  if (nameLower.includes("human")) return 1; // Golden Hour
  if (nameLower.includes("outreach") || nameLower.includes("sequence")) return 0; // Morning Dew
  if (nameLower.includes("growth") || nameLower.includes("scale")) return 0; // Morning Dew
  if (nameLower.includes("sales") || nameLower.includes("close")) return 6; // Coral Reef
  if (nameLower.includes("tech") || nameLower.includes("saas")) return 2; // Crystal Clear
  if (nameLower.includes("creative") || nameLower.includes("design")) return 2; // Crystal Clear
  if (nameLower.includes("cloud") || nameLower.includes("sky")) return 3; // Arctic Sky
  if (nameLower.includes("fresh") || nameLower.includes("new")) return 4; // Lemon Sorbet
  if (nameLower.includes("urgent") || nameLower.includes("hot")) return 5; // Coral Reef
  if (nameLower.includes("enterprise") || nameLower.includes("corp")) return 6; // Silver Mist
  if (nameLower.includes("trust") || nameLower.includes("secure")) return 2; // Crystal Clear
  if (nameLower.includes("water") || nameLower.includes("sea")) return 7; // Aqua Marina
  if (nameLower.includes("nature") || nameLower.includes("eco")) return 8; // Sage Garden
  if (nameLower.includes("gentle") || nameLower.includes("care")) return 9; // Blush Nude
  if (nameLower.includes("night") || nameLower.includes("dark")) return 10; // Starlight
  if (nameLower.includes("fun") || nameLower.includes("party")) return 4; // Lemon Sorbet
  if (nameLower.includes("summer") || nameLower.includes("warm")) return 1; // Golden Hour
  if (nameLower.includes("calm") || nameLower.includes("relax")) return 7; // Aqua Marina
  if (nameLower.includes("luxury") || nameLower.includes("premium")) return 6; // Silver Mist
  if (nameLower.includes("star") || nameLower.includes("bright")) return 10; // Starlight

  const hash = hashCode(templateName);
  return hash % backgrounds.length;
};

/**
 * Gets a consistent card background for a template based on its name.
 * @param templateName - The name of the template
 * @returns The CSS background string
 */
export const getTemplateCardBackground = (templateName: string): string => {
  const index = getIndex(templateName);
  return backgrounds[index];
};

/**
 * Gets a consistent orb/sphere gradient for a template based on its name.
 * Matches the color theme of the card background.
 * @param templateName - The name of the template
 * @returns The CSS background string for the orb
 */
export const getTemplateOrbBackground = (templateName: string): string => {
  const index = getIndex(templateName);
  return orbs[index];
};

/**
 * Gets the orb theme index (0–10) for a template name. Used by the Lottie orb generator.
 * @param templateName - The name of the template
 * @returns Theme index matching ORB_CONFIG.themes in orb-lottie-generator
 */
export const getTemplateOrbThemeId = (templateName: string): number => {
  return getIndex(templateName);
};
