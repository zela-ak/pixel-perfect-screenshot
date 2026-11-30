import { formatShortDate, type Book } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { BookCover } from "./BookCover";
import { BookLink } from "./BookLink";
import { Price } from "./Price";

/** A quiet numbered line: used for new arrivals and search results. */
export function BookLine({ book, index, meta }: { book: Book; index: number; meta?: "date" | "price" }) {
  return (
    <BookLink
      bookId={book.id}
      className="grid grid-cols-[1.75rem_3rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-3.5"
    >
      <span className="text-xs tabular-nums text-muted-foreground">
        {String(index + 1).padStart(2, "0")}
      </span>
      <BookCover book={book} className="w-12" />
      <span className="min-w-0">
        <span className="font-display block truncate text-xl leading-tight">{book.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{book.author}</span>
      </span>
      {meta === "price" ? (
        <Price book={book} className="max-w-28 justify-end text-right" />
      ) : (
        <span className="text-xs text-muted-foreground">{formatShortDate(book.published_at)}</span>
      )}
    </BookLink>
  );
}

/** A larger editorial entry that alternates sides down the page. */
export function BookFeature({ book, flip, priority }: { book: Book; flip: boolean; priority?: boolean }) {
  return (
    <BookLink
      bookId={book.id}
      className={cn(
        "grid items-end gap-5",
        flip ? "grid-cols-[minmax(0,1fr)_38%] text-right" : "grid-cols-[38%_minmax(0,1fr)]",
      )}
    >
      <BookCover
        book={book}
        priority={priority ?? false}
        className={cn(flip ? "order-2 rotate-[1.5deg]" : "-rotate-[1.5deg]")}
      />
      <span className="min-w-0 pb-2">
        <span className="font-display block text-[1.75rem] leading-[1.05]">{book.title}</span>
        <span className="mt-2 block text-sm text-muted-foreground">{book.author}</span>
        <Price book={book} className={cn("mt-3", flip && "justify-end")} />
      </span>
    </BookLink>
  );
}

/** A frosted ticket with the cover breaking out of it: used for special offers. */
export function OfferTicket({ book }: { book: Book }) {
  return (
    <BookLink
      bookId={book.id}
      className="glass-flat grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-5 rounded-[1.75rem] p-4 pr-5"
    >
      <BookCover book={book} className="-my-8 -rotate-3" />
      <span className="min-w-0">
        <span className="eyebrow text-glow">Special offer</span>
        <span className="font-display mt-1.5 block truncate text-2xl leading-tight">
          {book.title}
        </span>
        <span className="block truncate text-sm text-muted-foreground">{book.author}</span>
        <Price book={book} className="mt-2" />
      </span>
    </BookLink>
  );
}
