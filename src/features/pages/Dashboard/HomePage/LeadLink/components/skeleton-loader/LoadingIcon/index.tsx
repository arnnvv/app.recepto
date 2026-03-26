import Lottie from "lottie-react";
import SparkleAnimation from "@assets/animations/sparkle.json";
import Styles from "./index.module.scss";

export const LoaderIcon = ({ sparkle }: { sparkle?: boolean }) => {
  return (
    <div className={Styles.loaderIcon}>
      {sparkle && (
        <Lottie
          style={{
            height: "20px",
          }}
          animationData={SparkleAnimation}
        />
      )}
      <div className="skeleton-base" />
    </div>
  );
};
