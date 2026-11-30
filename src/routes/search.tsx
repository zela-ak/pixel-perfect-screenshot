import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { Search as SearchIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BookLine } from "@/components/shop/BookRows";
import { CatalogError } from "@/components/shop/CatalogError";
import { PageHeader } from "@/components/shop/PageHeader";
import { searchBooks } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

const TITLE = "Search — NGESSI LIBRARY";
const DESCRIPTION = "Search NGESSI LIBRARY by book title or author.";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string; book?: string } => {
    const out: { q?: string; book?: string } = {};
    const q = search["q"];
    const book = search["book"];
    if (typeof q === "string" && q) out.q = q;
    if (typeof book === "string" && book) out.book = book;
    return out;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
  errorComponent: ({ reset }: ErrorComponentProps) => <CatalogError reset={reset} />,
  notFoundComponent: () => null,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const [text, setText] = useState(q ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // The search runs on the catalogue already on this device, so it works without internet.
  const results = searchBooks(data.books, text);
  const authors = [...new Set(data.books.map((b) => b.author))].slice(0, 6);

  const update = (value: string) => {
    setText(value);
    void navigate({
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
    <div className="pb-36">
      <PageHeader label="Search" />
      <div className="mx-auto w-full max-w-3xl px-5">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-8">
          <label htmlFor="book-search" className="sr-only">
            Search by title or author
          </label>
          <div className="glass grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-full pl-5 pr-2">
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
          <div className="mt-12">
            <p className="font-display text-4xl leading-tight">
              Who are you
              <br />
              <em className="pl-6">looking for?</em>
            </p>
            {authors.length > 0 && (
              <>
                <p className="eyebrow mt-10 text-muted-foreground">Authors on the shelves</p>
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
          <div className="mt-12">
            <p className="font-display text-4xl leading-tight">Nothing by that name.</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Try a shorter word from the title, or the author's surname.
            </p>
          </div>
        ) : (
          <>
            <p className="eyebrow mt-10 text-muted-foreground" aria-live="polite">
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
      </div>
    </div>
  );
}
