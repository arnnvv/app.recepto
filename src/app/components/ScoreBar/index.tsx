import { useEffect, useRef, useState } from "react";
import styles from "./index.module.scss";
import scoreStyles from "./score.module.scss";

interface ScoreBarProps {
  rating: number;
  /** Optional height in percent (0–100). When omitted, uses rating for height. Use for feedback scores (2–10) mapped to bar height. */
  heightPercent?: number;
  variant?: "gradient" | "solid";
  className?: string;
}

const ScoreBar: React.FC<ScoreBarProps> = ({ rating, heightPercent, variant = "solid", className = "" }) => {
  const barHeight = heightPercent ?? rating;
  const gradientStyle = variant === "gradient" ? { height: `${barHeight}%` } : {};
  const variantClass = variant === "solid" ? "is-solid" : "";
  const scoreClass = `s${Math.round(rating)}` as keyof typeof scoreStyles;
  const prevValueRef = useRef<number | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (prevValueRef.current !== null && prevValueRef.current !== barHeight) {
      setIsBlinking(true);
      prevValueRef.current = barHeight;
      const t = setTimeout(() => setIsBlinking(false), 450);
      return () => clearTimeout(t);
    }
    prevValueRef.current = barHeight;
  }, [barHeight]);

  const gradientClassName = [styles.scoreBarGradient, scoreStyles[scoreClass], variantClass];
  if (isBlinking) {
    gradientClassName.push(styles.scoreBarGradientBlink);
  }

  return (
    <div className={[styles.scoreBar, className].join(" ")}>
      <div className={gradientClassName.join(" ")} style={gradientStyle}>
        {Math.round(rating)}
      </div>
    </div>
  );
};

export default ScoreBar;
