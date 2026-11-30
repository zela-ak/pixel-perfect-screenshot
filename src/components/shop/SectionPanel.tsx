import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearch } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, Search as SearchIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useSwipeDown } from "@/hooks/use-swipe-down";
import {
  booksInCategory,
  newArrivals,
  offerBooks,
  recommendedBooks,
  searchBooks,
  type Catalog,
} from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

import { BookCover } from "./BookCover";
import { BookLink } from "./BookLink";
import { BookFeature, BookLine, OfferTicket } from "./BookRows";
import { PanelLink } from "./PanelLink";
import { Price } from "./Price";

type Props = { panelId: string | undefined; covered: boolean; onClose: () => void };

const LABELS: Record<string, string> = {
  arrivals: "New arrivals",
  recommended: "Recommended books",
  offers: "Special offers",
  shelves: "Categories",
  search: "Search",
};

/** A section of the library, shown as a page that rises from the bottom over the home screen. */
export function SectionPanel({ panelId, covered, onClose }: Props) {
  const { data } = useQuery(catalogQueryOptions);
  const panelRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipe = useSwipeDown(panelRef, onClose);

  // Keep showing the last section while the panel slides away.
  const [shown, setShown] = useState(panelId);
  useEffect(() => {
    if (panelId) setShown(panelId);
  }, [panelId]);
  const id = panelId ?? shown;
  const open = Boolean(panelId);

  useEffect(() => {
    if (!panelId) return;
    scrollRef.current?.scrollTo({ top: 0 });
    if (panelId !== "search") closeRef.current?.focus();
  }, [panelId]);

  const isShelf = id?.startsWith("shelf-") ?? false;
  const category = isShelf ? data?.categories.find((c) => c.slug === id?.slice(6)) : undefined;
  const label = isShelf ? "Category" : id ? (LABELS[id] ?? "Library") : "Library";

  return (
    <aside
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={category?.name ?? label}
      data-open={open}
      data-covered={covered}
      inert={!open || covered}
      className="panel glass-strong fixed inset-x-0 bottom-0 top-[max(env(safe-area-inset-top),3.5rem)] z-40 mx-auto flex max-w-3xl flex-col overflow-hidden rounded-t-[2.25rem] shadow-float"
    >
      <div
        {...swipe}
        className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center"
        aria-hidden
      >
        <span className="h-1 w-10 rounded-full bg-foreground/40" />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 pb-3">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={isShelf ? "Back to categories" : "Close"}
          className="glass flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          {isShelf ? (
            <ChevronLeft className="h-5 w-5" aria-hidden />
          ) : (
            <ChevronDown className="h-5 w-5" aria-hidden />
          )}
        </button>
        <p className="eyebrow truncate text-center text-muted-foreground">{label}</p>
        <span className="w-11" aria-hidden />
      </div>

      <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-6 pb-16">
        {data && id === "arrivals" && <Arrivals data={data} />}
        {data && id === "recommended" && <Recommended data={data} />}
        {data && id === "offers" && <Offers data={data} />}
        {data && id === "shelves" && <Shelves data={data} />}
        {data && id === "search" && <SearchSection data={data} active={panelId === "search"} />}
        {data && isShelf && <Shelf data={data} slug={id?.slice(6) ?? ""} />}
      </div>
    </aside>
  );
}

function Heading({ first, second }: { first: string; second?: string }) {
  return (
    <h2 className="font-display mt-3 text-[2.9rem] leading-[0.95]">
      {first}
      {second && (
        <>
          <br />
          <em className="pl-8">{second}</em>
        </>
      )}
    </h2>
  );
}

function Arrivals({ data }: { data: Catalog }) {
  const books = newArrivals(data.books, 12);
  return (
    <>
      <Heading first="Fresh on" second="the shelves." />
      <ol className="mt-8 border-t border-border">
        {books.map((book, i) => (
          <li key={book.id}>
            <BookLine book={book} index={i} />
          </li>
        ))}
      </ol>
      {books.length === 0 && <Empty>No books have arrived yet.</Empty>}
    </>
  );
}

function Recommended({ data }: { data: Catalog }) {
  const books = recommendedBooks(data.books);
  return (
    <>
      <Heading first="Worth" second="your evening." />
      <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 pb-10 sm:grid-cols-3">
        {books.map((book, i) => (
          <li key={book.id} className={i % 2 === 1 ? "translate-y-10" : undefined}>
            <BookLink bookId={book.id} className="block">
              <BookCover book={book} priority={i < 2} />
              <span className="font-display mt-4 block text-xl leading-tight">{book.title}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{book.author}</span>
              <Price book={book} className="mt-2" />
            </BookLink>
          </li>
        ))}
      </ul>
      {books.length === 0 && <Empty>No recommendations right now.</Empty>}
    </>
  );
}

function Offers({ data }: { data: Catalog }) {
  const books = offerBooks(data.books);
  return (
    <>
      <Heading first="Good books," second="gentler prices." />
      {books.length === 0 ? (
        <Empty>There are no offers right now. Look in again soon.</Empty>
      ) : (
        <ul className="mt-16 grid gap-12">
          {books.map((book) => (
            <li key={book.id}>
              <OfferTicket book={book} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Shelves({ data }: { data: Catalog }) {
  return (
    <>
      <Heading first="Choose" second="a shelf." />
      <ul className="mt-8">
        {data.categories.map((category, i) => {
          const books = booksInCategory(data.books, category.id);
          return (
            <li key={category.id} className="border-t border-border">
              <PanelLink
                panel={`shelf-${category.slug}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-6"
              >
                <span className="min-w-0">
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {String(i + 1).padStart(2, "0")} · {books.length}{" "}
                    {books.length === 1 ? "book" : "books"}
                  </span>
                  <span className="font-display mt-2 block text-[2.1rem] leading-none">
                    {category.name}
                  </span>
                  {category.tagline && (
                    <span className="mt-2 block text-sm text-muted-foreground">
                      {category.tagline}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-end pr-2" aria-hidden>
                  {books.slice(0, 3).map((book, n) => (
                    <BookCover
                      key={book.id}
                      book={book}
                      className={
                        n === 0 ? "w-12 -rotate-6" : n === 1 ? "-ml-5 w-14" : "-ml-5 w-12 rotate-6"
                      }
                    />
                  ))}
                </span>
              </PanelLink>
            </li>
          );
        })}
      </ul>
      {data.categories.length === 0 && <Empty>No categories have been added yet.</Empty>}
    </>
  );
}

function Shelf({ data, slug }: { data: Catalog; slug: string }) {
  const category = data.categories.find((c) => c.slug === slug);
  if (!category) return <Empty>This category isn't here any more.</Empty>;
  const books = booksInCategory(data.books, category.id);
  return (
    <>
      <Heading first={category.name} />
      <p className="mt-4 max-w-sm text-sm text-muted-foreground">
        {category.tagline} {books.length} {books.length === 1 ? "book" : "books"}.
      </p>
      <ul className="mt-10 grid gap-12">
        {books.map((book, i) => (
          <li key={book.id}>
            <BookFeature book={book} flip={i % 2 === 1} priority={i === 0} />
          </li>
        ))}
      </ul>
      {books.length === 0 && <Empty>No books here yet. New titles arrive often.</Empty>}
    </>
  );
}

function SearchSection({ data, active }: { data: Catalog; active: boolean }) {
  const router = useRouter();
  const search = useSearch({ strict: false });
  const [text, setText] = useState(search.q ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true });
  }, [active]);

  // Runs on the catalogue already on this device, so it works without internet.
  const results = searchBooks(data.books, text);
  const authors = [...new Set(data.books.map((b) => b.author))].slice(0, 6);

  const update = (value: string) => {
    setText(value);
    void router.navigate({
      to: ".",
      search: (prev) => {
        const next = { ...prev };
        if (value.trim()) next.q = value;
        else delete next.q;
        return next;
      },
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-2">
        <label htmlFor="book-search" className="sr-only">
          Search by title or author
        </label>
        <div className="glass-flat grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-full pl-5 pr-2">
          <SearchIcon className="h-5 w-5" aria-hidden />
          <input
            ref={inputRef}
            id="book-search"
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={text}
            onChange={(e) => update(e.target.value)}
            placeholder="Title or author"
            className="h-full w-full bg-transparent text-lg outline-hidden placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              onClick={() => update("")}
              aria-label="Clear search"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-accent"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      </form>

      {!text.trim() ? (
        <div className="mt-10">
          <p className="font-display text-4xl leading-tight">
            Who are you
            <br />
            <em className="pl-6">looking for?</em>
          </p>
          {authors.length > 0 && (
            <>
              <p className="eyebrow mt-8 text-muted-foreground">Authors on the shelves</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {authors.map((author) => (
                  <li key={author}>
                    <button
                      type="button"
                      onClick={() => update(author)}
                      className="glass-flat min-h-11 rounded-full px-4 text-sm"
                    >
                      {author}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : results.length === 0 ? (
        <div className="mt-10">
          <p className="font-display text-4xl leading-tight">Nothing by that name.</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Try a shorter word from the title, or the author's surname.
          </p>
        </div>
      ) : (
        <>
          <p className="eyebrow mt-8 text-muted-foreground" aria-live="polite">
            {results.length} {results.length === 1 ? "book" : "books"} found
          </p>
          <ol className="mt-4 border-t border-border">
            {results.map((book, i) => (
              <li key={book.id}>
                <BookLine book={book} index={i} meta="price" />
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="mt-10 max-w-xs text-sm text-muted-foreground">{children}</p>;
}
