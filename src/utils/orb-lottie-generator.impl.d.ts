/** Lottie animation data shape (minimal for lottie-react). */
export interface OrbLottieData {
  v: string;
  fr: number;
  ip: number;
  op: number;
  w: number;
  h: number;
  layers: unknown[];
  [key: string]: unknown;
}

/**
 * Generates Lottie JSON for the AI orb by theme id (0–10).
 */
export function generateOrbLottie(themeId?: number): OrbLottieData;
