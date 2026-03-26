import { RefObject, useEffect } from "react";

const useClickOutside = <T extends HTMLElement = HTMLDivElement>(callback: () => void, ...refs: RefObject<T>[]) => {
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        refs.reduce((acc, curr) => {
          return acc && !curr.current?.contains(event.target as Node);
        }, true)
      ) {
        callback();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [callback]);
};

export default useClickOutside;
