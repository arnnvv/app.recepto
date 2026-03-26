import { useLayoutEffect, useMemo, useRef } from "react";

export const useDebounce = <T extends (...args: any[]) => void>(callback: T, delay: number) => {
  const callbackRef = useRef(callback);

  useLayoutEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  let timer: NodeJS.Timeout;

  const naiveDebounce = (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      callbackRef.current(...args);
    }, delay);
  };

  return useMemo(() => naiveDebounce, [delay]);
};
