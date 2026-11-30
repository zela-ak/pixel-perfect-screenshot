import { Link, useRouterState } from "@tanstack/react-router";
import { Home, LibraryBig, Search, Tag } from "lucide-react";

import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
  {
    to: "/categories",
    label: "Shelves",
    icon: LibraryBig,
    match: (p: string) => p.startsWith("/categor"),
  },
  { to: "/search", label: "Search", icon: Search, match: (p: string) => p.startsWith("/search") },
  { to: "/offers", label: "Offers", icon: Tag, match: (p: string) => p.startsWith("/offers") },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-5 pb-[max(env(safe-area-inset-bottom),1rem)]"
    >
      <ul className="glass-strong pointer-events-auto flex items-center gap-1 rounded-full p-1.5 shadow-float">
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                  active ? "bg-primary text-primary-foreground" : "text-foreground",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className={active ? "" : "sr-only"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
