import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowUpRight, Search } from "lucide-react";

import { BookCover } from "@/components/shop/BookCover";
import { BookLink } from "@/components/shop/BookLink";
import { BookLine, OfferTicket } from "@/components/shop/BookRows";
import { CatalogError } from "@/components/shop/CatalogError";
import { MenuButton, Wordmark } from "@/components/shop/PageHeader";
import { Price } from "@/components/shop/Price";
import {
  booksInCategory,
  featuredBooks,
  newArrivals,
  offerBooks,
  recommendedBooks,
} from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";
import { cn } from "@/lib/utils";

const TITLE = "NGESSI LIBRARY — Digital books to discover and read";
const DESCRIPTION =
  "Featured books, new arrivals, recommendations and special offers from a curated digital library.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: ({ reset }: ErrorComponentProps) => <CatalogError reset={reset} />,
  notFoundComponent: () => null,
});

function SectionLabel({ id, children, aside }: { id: string; children: string; aside?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={id} className="eyebrow text-muted-foreground">
        {children}
      </h2>
      {aside && <p className="font-display text-base italic text-muted-foreground">{aside}</p>}
    </div>
  );
}

function Index() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const { books, categories } = data;
  const featured = featuredBooks(books);
  const arrivals = newArrivals(books, 4);
  const recommended = recommendedBooks(books).slice(0, 4);
  const offers = offerBooks(books).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-6xl pb-36">
      <header className="flex items-center justify-between gap-4 px-5 pt-safe">
        <Wordmark />
        <MenuButton />
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-10">
        <div className="rise-in px-5 pt-12 lg:pt-0">
          <h1 className="font-display text-[3.4rem] leading-[0.95] lg:text-[4.4rem]">
            A library that
            <br />
            <span className="whitespace-nowrap">
              <em className="pl-10">travels</em> with you.
            </span>
          </h1>
          <p className="mt-5 max-w-xs text-sm text-muted-foreground">
            {books.length} {books.length === 1 ? "book" : "books"} across {categories.length}{" "}
            {categories.length === 1 ? "shelf" : "shelves"}, ready to read wherever you are.
          </p>
          <Link
            to="/search"
            className="glass mt-8 flex h-14 max-w-md items-center gap-3 rounded-full px-5 text-sm text-muted-foreground"
          >
            <Search className="h-5 w-5 shrink-0 text-foreground" aria-hidden />
            Search by title or author
          </Link>
        </div>

        {featured.length > 0 && (
          <section aria-labelledby="featured" className="mt-14 min-w-0 lg:mt-10">
            <div className="px-5">
              <SectionLabel id="featured" aside="Chosen by the librarian">
                Featured books
              </SectionLabel>
            </div>
            <ul className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 pt-12">
              {featured.map((book, i) => (
                <li
                  key={book.id}
                  className={cn(
                    "relative shrink-0 snap-center",
                    i === 0 ? "w-[56vw] max-w-[250px]" : "w-[46vw] max-w-[200px]",
                    i % 2 === 1 && "mt-10",
                  )}
                >
                  <BookLink bookId={book.id} className="block">
                    <span
                      aria-hidden
                      className="font-display absolute -top-9 right-0 text-6xl text-foreground/25"
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <BookCover
                      book={book}
                      priority={i === 0}
                      className={i % 2 === 0 ? "-rotate-[1.5deg]" : "rotate-[1.5deg]"}
                    />
                    <span className="font-display mt-5 block text-2xl leading-[1.05]">
                      {book.title}
                    </span>
                    <span className="mt-1.5 block text-sm text-muted-foreground">{book.author}</span>
                  </BookLink>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="mt-16 grid gap-16 px-5 lg:grid-cols-2 lg:gap-20">
        {arrivals.length > 0 && (
          <section aria-labelledby="arrivals">
            <SectionLabel id="arrivals" aside="Fresh on the shelves">
              New arrivals
            </SectionLabel>
            <ol className="mt-4 border-t border-border">
              {arrivals.map((book, i) => (
                <li key={book.id}>
                  <BookLine book={book} index={i} />
                </li>
              ))}
            </ol>
          </section>
        )}

        {categories.length > 0 && (
          <section aria-labelledby="shelves">
            <SectionLabel id="shelves">Categories</SectionLabel>
            <ul className="mt-4">
              {categories.map((category, i) => (
                <li key={category.id}>
                  <Link
                    to="/category/$slug"
                    params={{ slug: category.slug }}
                    className={cn(
                      "group flex items-start justify-between gap-4 py-3",
                      i % 2 === 1 && "pl-8",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="font-display text-[2.3rem] leading-none">
                        {category.name}
                      </span>
                      <sup className="ml-1.5 text-xs font-semibold text-glow">
                        {booksInCategory(books, category.id).length}
                      </sup>
                      {category.tagline && (
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {category.tagline}
                        </span>
                      )}
                    </span>
                    <ArrowUpRight className="mt-2 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {recommended.length > 0 && (
        <section aria-labelledby="recommended" className="mt-16 px-5">
          <SectionLabel id="recommended" aside="Worth your evening">
            Recommended books
          </SectionLabel>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 pb-10 lg:grid-cols-4 lg:gap-x-14">
            {recommended.map((book, i) => (
              <li key={book.id} className={i % 2 === 1 ? "translate-y-10" : undefined}>
                <BookLink bookId={book.id} className="block">
                  <BookCover book={book} />
                  <span className="font-display mt-4 block text-xl leading-tight">{book.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{book.author}</span>
                  <Price book={book} className="mt-2" />
                </BookLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {offers.length > 0 && (
        <section aria-labelledby="offers" className="mt-16 px-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="offers" className="eyebrow text-muted-foreground">
              Special offers
            </h2>
            <Link to="/offers" className="text-sm underline decoration-glow underline-offset-4">
              All offers
            </Link>
          </div>
          <ul className="mt-12 grid gap-12 lg:grid-cols-3 lg:gap-6">
            {offers.map((book) => (
              <li key={book.id}>
                <OfferTicket book={book} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {books.length === 0 && (
        <p className="font-display px-5 pt-16 text-3xl">The shelves are being stocked.</p>
      )}
    </div>
  );
}
