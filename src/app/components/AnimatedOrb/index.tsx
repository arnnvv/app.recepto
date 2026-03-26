import React, { useMemo } from "react";
import { getTemplateOrbThemeId } from "@utils/template-card-backgrounds";
import Styles from "./index.module.scss";

// Converts hex color to rgb values for use in radial gradients with opacity
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : "255, 255, 255";
};

// Matches orb themes exactly from the design spec
const ORB_THEMES = [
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
];

type AnimatedOrbColors = {
  bg?: string;
  c1: string;
  c2: string;
  c3: string;
};

interface AnimatedOrbProps {
  /** The template name to derive the theme from */
  templateName?: string;
  /** Explicit theme ID (0-10) if you don't have a template name */
  themeId?: number;
  /** Optional seed for stable theme selection (e.g. playId) */
  seed?: string;
  /** Override theme colors (useful when tying orb to a play color) */
  colors?: AnimatedOrbColors;
  /** CSS className for the container */
  className?: string;
  /** Size of the orb (width and height) */
  size?: number | string;
}

const hashStringToInt = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const AnimatedOrb: React.FC<AnimatedOrbProps> = ({ templateName, themeId, seed, colors, className, size }) => {
  const resolvedThemeId = useMemo(() => {
    if (themeId !== undefined) return themeId;
    if (templateName) return getTemplateOrbThemeId(templateName);
    if (seed) return hashStringToInt(seed) % ORB_THEMES.length;
    return 0; // Default to Apple AI theme
  }, [themeId, templateName, seed]);

  const theme = ORB_THEMES[Math.max(0, Math.min(resolvedThemeId, ORB_THEMES.length - 1))] || ORB_THEMES[0];
  const resolvedColors: AnimatedOrbColors = colors ?? theme;

  const containerStyle: React.CSSProperties = {
    "--bg": resolvedColors.bg ?? "transparent",
    "--c1-rgb": hexToRgb(resolvedColors.c1),
    "--c2-rgb": hexToRgb(resolvedColors.c2),
    "--c3-rgb": hexToRgb(resolvedColors.c3),
    width: size,
    height: size,
  } as React.CSSProperties;

  const rootClassName = [Styles.orbContainer, className].filter(Boolean).join(" ");

  return (
    <div className={rootClassName} style={containerStyle} aria-hidden>
      <div className={Styles.orbRing} />
      <div className={Styles.orbSpinner} />
    </div>
  );
};

export default AnimatedOrb;
