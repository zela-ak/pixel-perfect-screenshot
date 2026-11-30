import { useRef, type PointerEvent, type RefObject } from "react";

/**
 * Drag-to-dismiss for a layer: attach the returned handlers to its grab handle. The layer
 * follows the finger and closes when pulled far enough, otherwise it settles back.
 */
export function useSwipeDown(target: RefObject<HTMLElement | null>, onClose: () => void) {
  const startY = useRef<number | null>(null);

  const settle = () => {
    startY.current = null;
    const element = target.current;
    if (!element) return;
    element.style.transition = "";
    element.style.transform = "";
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      startY.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const element = target.current;
      if (startY.current == null || !element) return;
      const distance = Math.max(0, event.clientY - startY.current);
      element.style.transition = "none";
      element.style.transform = `translateY(${distance}px)`;
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (startY.current == null) return;
      const distance = event.clientY - startY.current;
      settle();
      if (distance > 110) onClose();
    },
    onPointerCancel: settle,
  };
}
