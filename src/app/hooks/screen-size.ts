import { useState, useEffect, useMemo } from "react";
import { DESKTOP_SIZE, LAPTOP_SIZE, MOBILE_SIZE, TABLET_SIZE } from "@utils/constants";

const useScreenSize = () => {
  const [screenSize, setScreenSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    const handleResize = () => {
      setScreenSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const isMobile = useMemo(() => screenSize.width <= MOBILE_SIZE, [screenSize.width]);

  const isTablet = useMemo(() => screenSize.width > MOBILE_SIZE && screenSize.width <= TABLET_SIZE, [screenSize.width]);

  const isLaptop = useMemo(() => screenSize.width > TABLET_SIZE && screenSize.width <= LAPTOP_SIZE, [screenSize.width]);

  const isDesktop = useMemo(
    () => screenSize.width > LAPTOP_SIZE && screenSize.width <= DESKTOP_SIZE,
    [screenSize.width]
  );

  return { isMobile, isTablet, isLaptop, isDesktop, screenSize };
};

export default useScreenSize;
