import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Search, X } from "lucide-react";
import { useEffect, useRef, type CSSProperties } from "react";

import { useOnline } from "@/hooks/use-online";
import { featuredBooks, offerBooks } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

import { BookCover } from "./BookCover";
import type { PanelId } from "./PanelLink";
import { InstallApp } from "./InstallApp";

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useQuery(catalogQueryOptions);
  const online = useOnline();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  const books = data?.books ?? [];
  const spotlight = featuredBooks(books)[0] ?? books[0];
  const links: { panel: PanelId; label: string; count: number }[] = [
    { panel: "arrivals", label: "New arrivals", count: Math.min(books.length, 12) },
    { panel: "recommended", label: "Recommended", count: books.filter((b) => b.is_recommended).length },
    { panel: "offers", label: "Special offers", count: offerBooks(books).length },
    { panel: "shelves", label: "Categories", count: data?.categories.length ?? 0 },
  ];

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-open={open}
      inert={!open}
      className="drawer glass-strong fixed inset-y-0 left-0 z-[60] flex w-[86%] max-w-[400px] flex-col overflow-y-auto rounded-r-[2.25rem] px-7 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-safe shadow-float"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-30"
      />
      <div className="relative flex items-center justify-between">
        <p className="font-display text-2xl tracking-[0.08em]">NGESSI</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <Link
        to="/"
        search={{ panel: "search" }}
        onClick={onClose}
        className="drawer-item glass-flat relative mt-8 flex h-13 min-h-13 items-center gap-3 rounded-full px-5 text-sm text-muted-foreground"
        style={delay(0)}
      >
        <Search className="h-5 w-5 text-foreground" aria-hidden />
        Search by title or author
      </Link>

      <nav aria-label="Menu" className="relative mt-8">
        <ul>
          <li className="drawer-item" style={delay(1)}>
            <Link to="/" onClick={onClose} className="flex items-baseline gap-4 py-1.5">
              <span className="w-6 text-xs tabular-nums text-muted-foreground">00</span>
              <span className="font-display text-[2.5rem] leading-none italic text-glow">Home</span>
            </Link>
          </li>
          {links.map((link, i) => (
            <li key={link.panel} className="drawer-item" style={delay(i + 2)}>
              <Link
                to="/"
                search={{ panel: link.panel }}
                onClick={onClose}
                className={i % 2 === 0 ? "flex items-baseline gap-4 py-1.5 pl-5" : "flex items-baseline gap-4 py-1.5"}
              >
                <span className="w-6 text-xs tabular-nums text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-[2.5rem] leading-none">{link.label}</span>
                <sup className="text-xs font-semibold text-glow">{link.count}</sup>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {spotlight && (
        <Link
          to="/"
          search={{ book: spotlight.id }}
          onClick={onClose}
          className="drawer-item glass-flat relative mt-10 grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-4 rounded-[1.75rem] p-3 pr-4"
          style={delay(7)}
        >
          <BookCover book={spotlight} className="-my-6 rotate-3" />
          <span className="min-w-0">
            <span className="eyebrow text-glow">Now featured</span>
            <span className="font-display mt-1 block truncate text-xl leading-tight">
              {spotlight.title}
            </span>
            <span className="block truncate text-xs text-muted-foreground">{spotlight.author}</span>
          </span>
          <ArrowUpRight className="h-5 w-5 text-muted-foreground" aria-hidden />
        </Link>
      )}

      <div className="relative mt-auto pt-10">
        <InstallApp />
        {!online && (
          <p className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-glow" aria-hidden />
            Offline — showing the library saved on this device
          </p>
        )}
        <Link
          to="/admin"
          onClick={onClose}
          className="text-xs text-muted-foreground underline underline-offset-4"
        >
          Owner sign in
        </Link>
      </div>
    </aside>
  );
}
