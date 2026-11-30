import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowUpRight, Search } from "lucide-react";

import { BookCover } from "@/components/shop/BookCover";
import { BookLink } from "@/components/shop/BookLink";
import { CatalogError } from "@/components/shop/CatalogError";
import { MenuButton, Wordmark } from "@/components/shop/PageHeader";
import { PanelLink } from "@/components/shop/PanelLink";
import { featuredBooks, getPricing, newArrivals, offerBooks, recommendedBooks } from "@/lib/catalog";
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

const doorClass =
  "glass-flat relative block h-full overflow-hidden rounded-[1.75rem] p-5 transition-transform active:scale-[0.98]";

// The home screen stays short: Featured is shown in full, and every other section is a door
// that opens as its own page rising from the bottom.
function Index() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const { books, categories } = data;
  const featured = featuredBooks(books);
  const arrivals = newArrivals(books, 12);
  const recommended = recommendedBooks(books);
  const offers = offerBooks(books);
  const bestSaving = Math.max(0, ...offers.map((b) => getPricing(b).percentOff));

  return (
    <div className="mx-auto w-full max-w-6xl pb-32">
      <header className="flex items-center justify-between gap-4 px-5 pt-safe">
        <Wordmark />
        <MenuButton />
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-10">
        <div className="rise-in px-5 pt-9 lg:pt-0">
          <h1 className="font-display text-[3.1rem] leading-[0.95] lg:text-[4.4rem]">
            A library that
            <br />
            <span className="whitespace-nowrap">
              <em className="pl-10">travels</em> with you.
            </span>
          </h1>
          <PanelLink
            panel="search"
            className="glass mt-7 flex h-14 max-w-md items-center gap-3 rounded-full px-5 text-sm text-muted-foreground"
          >
            <Search className="h-5 w-5 shrink-0 text-foreground" aria-hidden />
            Search by title or author
          </PanelLink>
        </div>

        {featured.length > 0 && (
          <section aria-labelledby="featured" className="mt-10 min-w-0">
            <h2 id="featured" className="eyebrow px-5 text-muted-foreground">
              Featured books
            </h2>
            <ul className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 pt-11">
              {featured.map((book, i) => (
                <li
                  key={book.id}
                  className={cn(
                    "relative shrink-0 snap-center",
                    i === 0 ? "w-[50vw] max-w-[230px]" : "w-[42vw] max-w-[190px]",
                    i % 2 === 1 && "mt-8",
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
                    <span className="font-display mt-4 block text-xl leading-[1.05]">
                      {book.title}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{book.author}</span>
                  </BookLink>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {books.length > 0 && (
        <section aria-label="More from the library" className="mt-8 px-5">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <li className="col-span-2">
              <PanelLink panel="arrivals" className={cn(doorClass, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4")}>
                <span className="min-w-0">
                  <span className="eyebrow text-muted-foreground">
                    {arrivals.length} fresh {arrivals.length === 1 ? "title" : "titles"}
                  </span>
                  <span className="font-display mt-2 block text-[2rem] leading-none">New arrivals</span>
                </span>
                <span className="flex items-end" aria-hidden>
                  {arrivals.slice(0, 3).map((book, n) => (
                    <BookCover
                      key={book.id}
                      book={book}
                      className={n === 0 ? "w-11 -rotate-6" : n === 1 ? "-ml-4 w-13" : "-ml-4 w-11 rotate-6"}
                    />
                  ))}
                </span>
              </PanelLink>
            </li>

            <li>
              <PanelLink panel="recommended" className={doorClass}>
                {recommended[0] && (
                  <BookCover
                    book={recommended[0]}
                    className="absolute -right-3 -top-4 w-[46%] rotate-6 opacity-90"
                  />
                )}
                <span className="eyebrow relative block pt-16 text-muted-foreground">
                  {recommended.length} picked
                </span>
                <span className="font-display relative mt-2 block text-[1.6rem] leading-[1.02]">
                  Recommended
                  <br />
                  books
                </span>
              </PanelLink>
            </li>

            <li>
              <PanelLink panel="offers" className={doorClass}>
                <span
                  aria-hidden
                  className="absolute -right-10 -top-10 h-32 w-32 bg-[radial-gradient(closest-side,var(--glow),transparent)] opacity-40"
                />
                <span className="font-display relative block text-[3.2rem] leading-none text-glow">
                  {bestSaving > 0 ? `−${bestSaving}%` : "0"}
                </span>
                <span className="eyebrow relative mt-2 block text-muted-foreground">
                  {offers.length} on offer
                </span>
                <span className="font-display relative mt-2 block text-[1.6rem] leading-[1.02]">
                  Special
                  <br />
                  offers
                </span>
              </PanelLink>
            </li>

            <li className="col-span-2 lg:col-span-4">
              <PanelLink panel="shelves" className={cn(doorClass, "grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4")}>
                <span className="min-w-0">
                  <span className="eyebrow text-muted-foreground">Categories</span>
                  <span className="font-display mt-2 block text-[1.45rem] leading-[1.15]">
                    {categories.map((c) => c.name).join(" · ") || "Coming soon"}
                  </span>
                </span>
                <ArrowUpRight className="h-5 w-5 text-muted-foreground" aria-hidden />
              </PanelLink>
            </li>
          </ul>
        </section>
      )}

      {books.length === 0 && (
        <p className="font-display px-5 pt-16 text-3xl">The shelves are being stocked.</p>
      )}
    </div>
  );
}
