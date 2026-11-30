import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import { useOnline } from "@/hooks/use-online";
import { catalogQueryOptions } from "@/lib/catalog-query";

const links = [
  { to: "/", label: "Home" },
  { to: "/categories", label: "Shelves" },
  { to: "/search", label: "Search" },
  { to: "/offers", label: "Special offers" },
] as const;

export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useQuery(catalogQueryOptions);
  const online = useOnline();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-open={open}
      inert={!open}
      className="drawer glass-strong fixed inset-y-0 left-0 z-40 flex w-[84%] max-w-[380px] flex-col overflow-y-auto rounded-r-[2rem] px-7 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-safe shadow-float"
    >
      <div className="flex items-center justify-between">
        <p className="eyebrow text-muted-foreground">Menu</p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="glass flex h-11 w-11 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <nav aria-label="Menu" className="mt-10">
        <ul className="space-y-1">
          {links.map((link, i) => (
            <li key={link.to}>
              <Link
                to={link.to}
                onClick={onClose}
                className="group flex items-baseline gap-4 py-2"
                activeOptions={{ exact: true }}
                activeProps={{ className: "text-glow" }}
              >
                <span className="w-6 text-xs tabular-nums text-muted-foreground">0{i + 1}</span>
                <span className="font-display text-[2.6rem] leading-none">{link.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {data && data.categories.length > 0 && (
        <div className="mt-10 border-t border-border pt-6">
          <p className="eyebrow text-muted-foreground">On the shelves</p>
          <ul className="mt-4 space-y-3">
            {data.categories.map((category) => (
              <li key={category.id}>
                <Link
                  to="/category/$slug"
                  params={{ slug: category.slug }}
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between gap-3 text-base"
                >
                  <span className="min-w-0 truncate">{category.name}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {data.books.filter((b) => b.category_id === category.id).length}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-10">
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
