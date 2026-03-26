import { useEffect, RefObject } from "react";

export const useScrollClose = (
  isOpen: boolean,
  onClose: () => void,
  dropdownRef: RefObject<HTMLElement>,
  triggerRef: RefObject<HTMLElement>
) => {
  useEffect(() => {
    if (!isOpen || !dropdownRef.current || !triggerRef.current) return;

    const handleScroll = () => {
      if (!dropdownRef.current || !triggerRef.current) return;

      const scrollableParent = findScrollableParent(triggerRef.current);
      if (!scrollableParent) return;

      const dropdownRect = dropdownRef.current.getBoundingClientRect();
      const parentRect = scrollableParent.getBoundingClientRect();

      // Check if the dropdown options have reached or gone past the top of the scrollable parent
      if (dropdownRect.top <= parentRect.top) {
        onClose();
      }
    };

    // Find all scrollable parents and add event listeners
    const scrollableParents = findAllScrollableParents(triggerRef.current);

    scrollableParents.forEach((parent) => {
      parent.addEventListener("scroll", handleScroll, { passive: true });
    });

    // Also listen to window scroll
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      scrollableParents.forEach((parent) => {
        parent.removeEventListener("scroll", handleScroll);
      });
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isOpen, onClose, dropdownRef, triggerRef]);
};

const findScrollableParent = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement;

  while (parent) {
    const computedStyle = window.getComputedStyle(parent);
    const overflowY = computedStyle.overflowY;
    const overflowX = computedStyle.overflowX;

    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowX === "auto" || overflowX === "scroll") &&
      (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth)
    ) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return document.documentElement;
};

const findAllScrollableParents = (element: HTMLElement): HTMLElement[] => {
  const scrollableParents: HTMLElement[] = [];
  let parent = element.parentElement;

  while (parent) {
    const computedStyle = window.getComputedStyle(parent);
    const overflowY = computedStyle.overflowY;
    const overflowX = computedStyle.overflowX;

    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowX === "auto" || overflowX === "scroll") &&
      (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth)
    ) {
      scrollableParents.push(parent);
    }

    parent = parent.parentElement;
  }

  scrollableParents.push(document.documentElement);

  return scrollableParents;
};
