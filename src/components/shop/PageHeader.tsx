import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ChevronLeft, Menu } from "lucide-react";

import { useShell } from "./shell-context";

export function MenuButton() {
  const { openMenu } = useShell();
  return (
    <button
      type="button"
      onClick={openMenu}
      aria-label="Open menu"
      className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-transform active:scale-95"
    >
      <Menu className="h-5 w-5" aria-hidden />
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

/** Header for inner screens: always shows the way back and where you are. */
export function PageHeader({ label }: { label: string }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  return (
    <header className="mx-auto grid w-full max-w-6xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 pt-safe">
      <button
        type="button"
        onClick={() => (canGoBack ? router.history.back() : void router.navigate({ to: "/" }))}
        aria-label="Go back"
        className="glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <p className="eyebrow truncate text-center text-muted-foreground">{label}</p>
      <MenuButton />
    </header>
  );
}
