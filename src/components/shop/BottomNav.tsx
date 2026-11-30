import { Link } from "@tanstack/react-router";
import { Home, LibraryBig, Search, Tag } from "lucide-react";

import { PanelLink, type PanelId } from "./PanelLink";

const panels: { panel: PanelId; label: string; icon: typeof Home }[] = [
  { panel: "shelves", label: "Shelves", icon: LibraryBig },
  { panel: "search", label: "Search", icon: Search },
  { panel: "offers", label: "Offers", icon: Tag },
];

/** Floating launcher: Home, plus the sections that rise as pages from the bottom. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-5 pb-[max(env(safe-area-inset-bottom),1rem)]"
    >
      <ul className="glass-strong pointer-events-auto flex items-center gap-1 rounded-full p-1.5 shadow-float">
        <li>
          <Link
            to="/"
            aria-current="page"
            className="flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            <Home className="h-5 w-5 shrink-0" aria-hidden />
            Home
          </Link>
        </li>
        {panels.map(({ panel, label, icon: Icon }) => (
          <li key={panel}>
            <PanelLink
              panel={panel}
              className="flex h-12 w-12 items-center justify-center rounded-full text-foreground transition-transform active:scale-90"
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span className="sr-only">{label}</span>
            </PanelLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
