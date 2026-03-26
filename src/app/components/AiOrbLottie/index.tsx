import React, { useMemo } from "react";
import Lottie from "lottie-react";
import Styles from "./index.module.scss";
import { generateOrbLottie } from "@utils/orb-lottie-generator";

interface AiOrbLottieProps {
  themeId?: number;
  size?: number | string;
  className?: string;
}

const AiOrbLottie: React.FC<AiOrbLottieProps> = ({ themeId = 0, size = 80, className }) => {
  const animationData = useMemo(() => generateOrbLottie(themeId), [themeId]);

  const rootClassName = [Styles["ai-orb-lottie"], className].filter(Boolean).join(" ");
  const animationClassName = Styles["ai-orb-lottieAnimation"];

  const dimension =
    typeof size === "number"
      ? {
          width: `${size}px`,
          height: `${size}px`,
        }
      : {
          width: size,
          height: size,
        };

  return (
    <div className={rootClassName}>
      <Lottie className={animationClassName} animationData={animationData} loop style={dimension} />
    </div>
  );
};

export default AiOrbLottie;
