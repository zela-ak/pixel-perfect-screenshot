import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, WifiOff, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useOnline } from "@/hooks/use-online";
import { useSwipeDown } from "@/hooks/use-swipe-down";
import { formatShortDate, type Book } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

import { BookCover } from "./BookCover";
import { Price } from "./Price";

type Props = { bookId: string | undefined; onClose: () => void };

/** A book opens as a layer above the screen it was found on. */
export function BookLayer({ bookId, onClose }: Props) {
  const { data, isPending } = useQuery(catalogQueryOptions);
  const online = useOnline();
  const [buyOpen, setBuyOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLElement>(null);
  const swipe = useSwipeDown(layerRef, onClose);

  const current = bookId ? data?.books.find((b) => b.id === bookId) : undefined;
  // Keep showing the last book while the layer slides away.
  const [shown, setShown] = useState<Book | undefined>(current);
  useEffect(() => {
    if (current) setShown(current);
  }, [current]);

  const open = Boolean(bookId);
  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
      scrollRef.current?.scrollTo({ top: 0 });
    } else {
      setBuyOpen(false);
    }
  }, [open, bookId]);

  const book = current ?? shown;
  const category = book ? data?.categories.find((c) => c.id === book.category_id) : undefined;
  const missing = open && !current && !isPending;

  return (
    <aside
      ref={layerRef}
      role="dialog"
      aria-modal="true"
      aria-label={book ? book.title : "Book"}
      data-open={open}
      inert={!open}
      className="layer glass-strong fixed inset-x-0 bottom-0 top-[max(env(safe-area-inset-top),0.75rem)] z-50 flex flex-col overflow-hidden rounded-t-[2rem] shadow-float lg:inset-y-3 lg:left-auto lg:right-3 lg:w-[540px] lg:rounded-[2rem]"
    >
      <div
        {...swipe}
        className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center lg:hidden"
        aria-hidden
      >
        <span className="h-1 w-10 rounded-full bg-foreground/40" />
      </div>
      <div className="relative z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 pb-2 lg:pt-4">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close book"
          className="glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
        >
          <ChevronDown className="h-5 w-5" aria-hidden />
        </button>
        <p className="eyebrow truncate text-center text-muted-foreground">
          {category?.name ?? "NGESSI Library"}
        </p>
        <span className="w-11" aria-hidden />
      </div>

      <div ref={scrollRef} className="no-scrollbar relative flex-1 overflow-y-auto overscroll-contain">
        {missing || !book ? (
          <div className="px-8 py-24 text-center">
            <h2 className="font-display text-3xl">This book isn't on the shelves</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              It may have been removed, or it hasn't been saved on this device yet.
            </p>
          </div>
        ) : (
          <article className="px-6 pb-40">
            <div className="relative mx-auto mt-4 flex justify-center">
              <span
                aria-hidden
                className="absolute left-1/2 top-1/2 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-25"
              />
              <BookCover
                book={book}
                priority
                className="relative w-[54%] max-w-[230px] -rotate-2"
              />
            </div>

            <h2 className="font-display mt-10 text-[2.6rem] leading-[1.02]">{book.title}</h2>
            <p className="mt-3 text-base text-muted-foreground">by {book.author}</p>

            <dl className="mt-7 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 border-y border-border py-5 text-sm">
              {category && (
                <>
                  <dt className="eyebrow self-center text-muted-foreground">Shelf</dt>
                  <dd>
                    <Link
                      to="/"
                      search={{ panel: `shelf-${category.slug}` }}
                      className="underline decoration-glow underline-offset-4"
                    >
                      {category.name}
                    </Link>
                  </dd>
                </>
              )}
              <dt className="eyebrow self-center text-muted-foreground">Format</dt>
              <dd>Digital book</dd>
              <dt className="eyebrow self-center text-muted-foreground">Added</dt>
              <dd>{formatShortDate(book.published_at)}</dd>
            </dl>

            {book.description && (
              <div className="mt-7 space-y-4 text-[0.98rem] leading-relaxed text-foreground/90">
                {book.description.split(/\n{2,}/).map((paragraph, i) => (
                  <p
                    key={i}
                    className={
                      i === 0
                        ? "first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.85]"
                        : undefined
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            )}
          </article>
        )}
      </div>

      {book && !missing && (
        <div className="glass-strong absolute inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-[1.75rem] p-3 pl-5">
          <div className="min-w-0">
            <p className="eyebrow text-muted-foreground">Price</p>
            <Price book={book} size="lg" className="mt-0.5" />
          </div>
          <button
            type="button"
            onClick={() => setBuyOpen(true)}
            className="h-14 shrink-0 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground transition-transform active:scale-95"
          >
            Buy this book
          </button>
        </div>
      )}

      <div
        className="scrim absolute inset-0 z-20 bg-deep/60"
        data-open={buyOpen}
        onClick={() => setBuyOpen(false)}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buy this book"
        data-open={buyOpen}
        inert={!buyOpen}
        className="sheet absolute inset-x-0 bottom-0 z-30 rounded-t-[2rem] border-t border-glass-border bg-popover px-7 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-7"
      >
        <span className="glass flex h-12 w-12 items-center justify-center rounded-full">
          {online ? (
            <Smartphone className="h-5 w-5" aria-hidden />
          ) : (
            <WifiOff className="h-5 w-5" aria-hidden />
          )}
        </span>
        <h3 className="font-display mt-5 text-3xl leading-tight">
          {online ? "Mobile money checkout is on its way" : "You're offline"}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {online
            ? "Paying with M-Pesa, Tigo Pesa or Airtel Money will open here as soon as the library's payment account is connected. Nothing has been charged."
            : "Buying a book needs an internet connection. Everything already on this device is still here to browse."}
        </p>
        <button
          type="button"
          onClick={() => setBuyOpen(false)}
          className="mt-7 h-14 w-full rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-95"
        >
          Got it
        </button>
      </div>
    </aside>
  );
}
