import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";

import { useShell } from "./shell-context";

export function MenuButton() {
  const { openMenu } = useShell();
  return (
    <button
      type="button"
      onClick={openMenu}
      aria-label="Open menu"
      className="glass flex h-11 shrink-0 items-center gap-2.5 rounded-full pl-4 pr-5 text-sm font-semibold text-foreground transition-transform active:scale-95"
    >
      <Menu className="h-5 w-5" aria-hidden />
      Menu
    </button>
  );
}

export function Wordmark() {
  return (
    <Link to="/" className="flex min-w-0 flex-col leading-none" aria-label="NGESSI LIBRARY home">
      <span className="font-display text-[1.7rem] tracking-[0.08em]">NGESSI</span>
      <span className="eyebrow mt-1 text-muted-foreground">Library</span>
    </Link>
  );
}
