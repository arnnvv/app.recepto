export interface ColorScheme {
  primary: string;
  background: string;
  text: string;
}

/**
 * Global color schemes used consistently across the application
 * for plays, tags, and other UI elements that need consistent coloring
 */
export const COLOR_SCHEMES: ColorScheme[] = [
  // --- RED FAMILY (4) ---
  { primary: "#FF6B6B", background: "#FEF2F2", text: "#B91C1C" }, // Softer Red
  { primary: "#FF7A8A", background: "#FFF1F2", text: "#E11D48" }, // Softer Rose
  { primary: "#FF8FA3", background: "#FDF2F8", text: "#DB2777" }, // Softer Pink
  { primary: "#FF5A5A", background: "#FEF2F2", text: "#991B1B" }, // Softer Stronger Red

  // --- ORANGE/AMBER FAMILY (4) ---
  { primary: "#F97316", background: "#FFF7ED", text: "#EA580C" }, // Orange
  { primary: "#F59E0B", background: "#FFFBEB", text: "#D97706" }, // Amber
  { primary: "#EA580C", background: "#FFF7ED", text: "#C2410C" }, // Darker Orange
  { primary: "#FBBF24", background: "#FFFBEB", text: "#D97706" }, // Gold/Yellow-Orange

  // --- YELLOW/LIME FAMILY (4) ---
  { primary: "#EAB308", background: "#FEFCE8", text: "#CA8A04" }, // Yellow
  { primary: "#84CC16", background: "#F7FEE7", text: "#65A30D" }, // Lime
  { primary: "#A3E635", background: "#F7FEE7", text: "#65A30D" }, // Bright Lime Green
  { primary: "#D9D910", background: "#FEFCE8", text: "#A16207" }, // Olive Yellow

  // --- GREEN/EMERALD FAMILY (4) ---
  { primary: "#22C55E", background: "#F0FDF4", text: "#16A34A" }, // Green
  { primary: "#10B981", background: "#ECFDF5", text: "#047857" }, // Emerald
  { primary: "#059669", background: "#ECFDF5", text: "#047857" }, // Forest Green
  { primary: "#0D9488", background: "#F0FDFA", text: "#0F766E" }, // Dark Teal Green

  // --- TEAL/CYAN FAMILY (4) ---
  { primary: "#14B8A6", background: "#F0FDFA", text: "#0D9488" }, // Teal
  { primary: "#06B6D4", background: "#ECFEFF", text: "#0891B2" }, // Cyan
  { primary: "#0891B2", background: "#ECFEFF", text: "#0E7490" }, // Sky Blue-Cyan
  { primary: "#2DD4BF", background: "#F0FDFA", text: "#0D9488" }, // Light Teal

  // --- BLUE/SKY FAMILY (4) ---
  { primary: "#6B9AFF", background: "#EFF6FF", text: "#1D4ED8" }, // Softer Blue
  { primary: "#4AB8F0", background: "#F0F9FF", text: "#0284C7" }, // Softer Sky
  { primary: "#5B8AFF", background: "#EFF6FF", text: "#1D4ED8" }, // Softer Cobalt Blue
  { primary: "#3A9BDB", background: "#F0F9FF", text: "#0369A1" }, // Softer Darker Sky

  // --- INDIGO/VIOLET/PURPLE FAMILY (4) ---
  { primary: "#8B9CF6", background: "#EEF2FF", text: "#4338CA" }, // Softer Indigo
  { primary: "#A78BFA", background: "#F3E8FF", text: "#7C3AED" }, // Softer Purple
  { primary: "#C084FC", background: "#FAF5FF", text: "#9333EA" }, // Softer Violet
  { primary: "#9F7AEA", background: "#F3E8FF", text: "#6D28D9" }, // Softer Deep Purple

  // --- MAGENTA/FUCHSIA FAMILY (4) ---
  { primary: "#D946EF", background: "#FAE8FF", text: "#C026D3" }, // Magenta
  { primary: "#C026D3", background: "#FAE8FF", text: "#9333EA" }, // Dark Magenta
  { primary: "#DB2777", background: "#FDF2F8", text: "#BE185D" }, // Deep Rose-Pink
  { primary: "#deb6ff", background: "#F6F5FF", text: "#7C3AED" }, // Very Light Violet (Accent)
];

/**
 * Gets a consistent color scheme for a play or play instance.
 * Uses play id or play instance id (not title) so colors stay stable when titles change.
 * Uses a hash function to ensure the same id always gets the same color scheme.
 *
 * @param idOrFallback - Play id, play instance id, or fallback string (e.g. for non-play entities)
 * @returns A color scheme object with primary, background, and text colors
 */
export const getPlayColorScheme = (idOrFallback: string): ColorScheme => {
  if (!idOrFallback) {
    return COLOR_SCHEMES[0]; // Return first scheme as default
  }
  const hash = idOrFallback.split("").reduce((a, b) => {
    a = (a << 5) - a + b.charCodeAt(0);
    return a & a;
  }, 0);

  return COLOR_SCHEMES[Math.abs(hash) % COLOR_SCHEMES.length];
};

/**
 * Gets a color scheme by index (useful for sequential assignment)
 *
 * @param index - The index of the color scheme to return
 * @returns A color scheme object
 */
export const getColorSchemeByIndex = (index: number): ColorScheme => {
  return COLOR_SCHEMES[Math.abs(index) % COLOR_SCHEMES.length];
};

/**
 * Legacy function name for backward compatibility
 * @deprecated Use getPlayColorScheme instead
 */
export const getIntentColorScheme = getPlayColorScheme;
