import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export type PanelId = "arrivals" | "recommended" | "offers" | "shelves" | "search" | `shelf-${string}`;

type Props = { panel: PanelId; className?: string; children: ReactNode; onClick?: () => void };

/** Opens a section as a page that rises from the bottom, above the current screen. */
export function PanelLink({ panel, className, children, onClick }: Props) {
  return (
    <Link
      to="."
      search={(prev) => ({ ...prev, panel })}
      resetScroll={false}
      className={className}
      {...(onClick ? { onClick } : {})}
    >
      {children}
    </Link>
  );
}
