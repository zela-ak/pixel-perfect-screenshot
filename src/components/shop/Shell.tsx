import { useCanGoBack, useRouter, useRouterState, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { useHomeScroll } from "@/hooks/use-home-scroll";

import { BookLayer } from "./BookLayer";
import { BottomNav } from "./BottomNav";
import { Drawer } from "./Drawer";
import { SectionPanel } from "./SectionPanel";
import { ShellContext } from "./shell-context";

const PRIVATE_PREFIXES = ["/admin", "/auth", "/reset-password"];

/**
 * The app frame. The home screen lives on the stage; the menu, a section and an opened book sit
 * above it as layers while everything underneath steps back, blurs and keeps its place.
 */
export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const [menuOpen, setMenuOpen] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const isShop = !PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const bookId = isShop ? search.book : undefined;
  const panelId = isShop ? search.panel : undefined;
  const stageScroll = useRef<HTMLDivElement | null>(null);
  useHomeScroll(stageScroll, pathname === "/" && !menuOpen && !bookId && !panelId, () => {
    void router.navigate({ to: "/", search: { panel: "shelves" }, resetScroll: false });
  });

  useEffect(() => setMenuOpen(false), [pathname]);

  const closeLayer = useCallback(
    (key: "book" | "panel") => {
      if (canGoBack) {
        router.history.back();
        return;
      }
      void router.navigate({
        to: ".",
        search: (prev) => {
          const next = { ...prev };
          delete next[key];
          if (key === "panel") delete next.q;
          return next;
        },
        replace: true,
        resetScroll: false,
      });
    },
    [canGoBack, router],
  );
  const closeBook = useCallback(() => closeLayer("book"), [closeLayer]);
  const closePanel = useCallback(() => closeLayer("panel"), [closeLayer]);

  useEffect(() => {
    if (!menuOpen && !bookId && !panelId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) setMenuOpen(false);
      else if (bookId) closeBook();
      else closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, bookId, panelId, closeBook, closePanel]);

  // Swipe in from the left edge to open the menu, swipe left to put it away.
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch || !isShop) return;
    const dx = touch.clientX - start.x;
    const dy = Math.abs(touch.clientY - start.y);
    if (dy > 60) return;
    if (!menuOpen && !bookId && !panelId && start.x < 28 && dx > 70) setMenuOpen(true);
    if (menuOpen && dx < -70) setMenuOpen(false);
  };

  const context = useMemo(() => ({ openMenu: () => setMenuOpen(true) }), []);
  const layered = menuOpen ? "drawer" : bookId || panelId ? "true" : "false";
  const covered = layered !== "false";

  return (
    <ShellContext.Provider value={context}>
      <div
        className="fixed inset-0 overflow-hidden bg-deep"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="stage absolute inset-0 overflow-hidden bg-atmosphere"
          data-layered={layered}
          inert={covered}
        >
          <div
            ref={stageScroll}
            id="stage-scroll"
            data-scroll-restoration-id="stage"
            className="no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain"
          >
            {children}
          </div>
          {isShop && <BottomNav />}
        </div>

        {isShop && (
          <>
            <div
              className="scrim fixed inset-0 z-30 bg-deep/50 backdrop-blur-md"
              data-open={covered}
              onClick={() => {
                if (menuOpen) setMenuOpen(false);
                else if (bookId) closeBook();
                else closePanel();
              }}
              aria-hidden
            />
            <SectionPanel panelId={panelId} covered={Boolean(bookId)} onClose={closePanel} />
            <div
              className="scrim fixed inset-0 z-[45] bg-deep/45 backdrop-blur-sm"
              data-open={Boolean(bookId && panelId)}
              onClick={closeBook}
              aria-hidden
            />
            <BookLayer bookId={bookId} onClose={closeBook} />
            <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} />
          </>
        )}
      </div>
    </ShellContext.Provider>
  );
}
