import { useEffect, useState } from "react";

type DropdownPosition = {
  fitsBelow: boolean;
  fitsAbove: boolean;
};

export const useDropdownPosition = (
  triggerRef: React.RefObject<HTMLElement>,
  dropdownRef: React.RefObject<HTMLElement>,
  isOpen: boolean,
  buffer: number = 10
): DropdownPosition => {
  const [position, setPosition] = useState<DropdownPosition>({
    fitsBelow: true,
    fitsAbove: false,
  });

  useEffect(() => {
    if (!isOpen || !triggerRef.current || !dropdownRef.current) return;

    const checkPosition = () => {
      const triggerRect = triggerRef.current!.getBoundingClientRect();
      const dropdownRect = dropdownRef.current!.getBoundingClientRect();
      const viewportHeight = window.innerHeight;

      // Calculate space available in each direction
      const spaceBelow = viewportHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;

      // Check if dropdown fits in each position
      const fitsBelow = spaceBelow >= dropdownRect.height + buffer;
      const fitsAbove = spaceAbove >= dropdownRect.height + buffer;

      setPosition({
        fitsBelow,
        fitsAbove,
      });
    };

    // Use timeout to ensure the dropdown is rendered before checking position
    const timeoutId = setTimeout(checkPosition, 0);

    // Also check on window resize
    window.addEventListener("resize", checkPosition);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener("resize", checkPosition);
    };
  }, [isOpen, buffer, triggerRef, dropdownRef]);

  return position;
};
