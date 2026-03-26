import Lottie from "lottie-react";
import LoadingAnimation from "@assets/animations/universal-loader.json";
type Props = {
  height?: string;
  width?: string;
  className?: string;
  containerHeight?: string;
};

const LottieLoader = (props: Props) => {
  const { height, width, className, containerHeight } = props;
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: containerHeight ?? "100vh",
        width: "100%",
      }}
    >
      <Lottie
        style={{
          height: height ?? "200px",
          width: width ?? "200px",
        }}
        className={className}
        loop
        animationData={LoadingAnimation}
      />
    </div>
  );
};

export default LottieLoader;
