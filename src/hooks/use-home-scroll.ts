import { useEffect, useRef, type RefObject } from "react";
import { shouldOpenShelves } from "@/lib/home-scroll";

/** Only a user's vertical scroll may carry home into the shelves layer. */
export function useHomeScroll(
  target: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onOpen: () => void,
) {
  const callback = useRef(onOpen);
  callback.current = onOpen;

  useEffect(() => {
    const element = target.current;
    if (!element || !enabled) return;
    let intent = 0;
    let intentAt = 0;
    let opened = false;
    let touch: { x: number; y: number } | null = null;

    const check = () => {
      if (opened || Date.now() - intentAt > 300) return;
      if (
        shouldOpenShelves({
          enabled,
          scrollTop: element.scrollTop,
          scrollHeight: element.scrollHeight,
          clientHeight: element.clientHeight,
          verticalIntent: intent,
        })
      ) {
        opened = true;
        callback.current();
      }
    };
    const wheel = (event: WheelEvent) => {
      intent = event.deltaY > Math.abs(event.deltaX) ? event.deltaY : 0;
      intentAt = Date.now();
      check();
    };
    const start = (event: TouchEvent) => {
      const first = event.touches[0];
      touch = first ? { x: first.clientX, y: first.clientY } : null;
      intent = 0;
    };
    const move = (event: TouchEvent) => {
      const first = event.touches[0];
      if (!first || !touch) return;
      const dy = touch.y - first.clientY;
      const dx = Math.abs(touch.x - first.clientX);
      intent = dy > 24 && dy > dx ? dy : 0;
      intentAt = Date.now();
      check();
    };
    element.addEventListener("scroll", check, { passive: true });
    element.addEventListener("wheel", wheel, { passive: true });
    element.addEventListener("touchstart", start, { passive: true });
    element.addEventListener("touchmove", move, { passive: true });
    return () => {
      element.removeEventListener("scroll", check);
      element.removeEventListener("wheel", wheel);
      element.removeEventListener("touchstart", start);
      element.removeEventListener("touchmove", move);
    };
  }, [target, enabled]);
}
