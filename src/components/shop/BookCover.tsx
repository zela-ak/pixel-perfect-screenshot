import { useState } from "react";

import type { Book } from "@/lib/catalog";
import { cn } from "@/lib/utils";

type Props = {
  book: Pick<Book, "title" | "author" | "cover_url">;
  className?: string;
  /** The first cover a visitor sees loads immediately; the rest load as they come near. */
  priority?: boolean;
};

export function BookCover({ book, className, priority = false }: Props) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(book.cover_url) && !failed;

  return (
    <div
      className={cn(
        "relative aspect-[2/3] overflow-hidden rounded-[3px] bg-deep shadow-book",
        className,
      )}
    >
      {showImage ? (
        <img
          src={book.cover_url ?? undefined}
          alt={`Cover of ${book.title}`}
          width={480}
          height={720}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full flex-col justify-between bg-atmosphere p-[9%]">
          <span className="font-display text-[clamp(0.9rem,5cqw,1.6rem)] leading-[1.05] text-foreground">
            {book.title}
          </span>
          <span className="text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {book.author}
          </span>
        </div>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-linear-to-r from-foreground/25 to-transparent"
      />
    </div>
  );
}
