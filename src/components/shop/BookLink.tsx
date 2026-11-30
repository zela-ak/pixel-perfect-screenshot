import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type Props = { bookId: string; className?: string; children: ReactNode; label?: string };

/** Opens a book as a layer above the current screen, which stays where it was underneath. */
export function BookLink({ bookId, className, children, label }: Props) {
  return (
    <Link
      to="."
      search={(prev) => ({ ...prev, book: bookId })}
      resetScroll={false}
      className={className}
      aria-label={label}
    >
      {children}
    </Link>
  );
}
