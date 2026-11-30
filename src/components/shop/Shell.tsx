import { useCanGoBack, useRouter, useRouterState, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { BookLayer } from "./BookLayer";
import { BottomNav } from "./BottomNav";
import { Drawer } from "./Drawer";
import { ShellContext } from "./shell-context";

const PRIVATE_PREFIXES = ["/admin", "/auth", "/reset-password"];

/**
 * The app frame. Screens scroll inside the stage; the menu and an opened book sit above it as
 * layers while the stage steps back, keeping its place and state.
 */
export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useSearch({ strict: false });
  const [menuOpen, setMenuOpen] = useState(false);

  const isShop = !PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const bookId = isShop && typeof search.book === "string" ? search.book : undefined;

  useEffect(() => setMenuOpen(false), [pathname]);

  const closeBook = useCallback(() => {
    if (canGoBack) {
      router.history.back();
      return;
    }
    void router.navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev };
        delete next.book;
        return next;
      },
      replace: true,
      resetScroll: false,
    });
  }, [canGoBack, router]);

  useEffect(() => {
    if (!menuOpen && !bookId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) setMenuOpen(false);
      else closeBook();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, bookId, closeBook]);

  const context = useMemo(() => ({ openMenu: () => setMenuOpen(true) }), []);
  const layered = menuOpen ? "drawer" : bookId ? "true" : "false";
  const covered = layered !== "false";

  return (
    <ShellContext.Provider value={context}>
      <div className="fixed inset-0 overflow-hidden bg-deep">
        <div
          className="stage absolute inset-0 overflow-hidden bg-atmosphere"
          data-layered={layered}
          inert={covered}
        >
          <div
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
              className="scrim fixed inset-0 z-30 bg-deep/55 backdrop-blur-xs"
              data-open={covered}
              onClick={() => (menuOpen ? setMenuOpen(false) : closeBook())}
              aria-hidden
            />
            <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} />
            <BookLayer bookId={bookId} onClose={closeBook} />
          </>
        )}
      </div>
    </ShellContext.Provider>
  );
}
