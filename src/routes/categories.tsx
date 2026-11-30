import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";

import { BookCover } from "@/components/shop/BookCover";
import { CatalogError } from "@/components/shop/CatalogError";
import { PageHeader } from "@/components/shop/PageHeader";
import { booksInCategory } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

const TITLE = "Shelves — NGESSI LIBRARY";
const DESCRIPTION = "Browse the NGESSI LIBRARY by category.";

export const Route = createFileRoute("/categories")({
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
  component: Categories,
  errorComponent: ({ reset }: ErrorComponentProps) => <CatalogError reset={reset} />,
  notFoundComponent: () => null,
});

function Categories() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  return (
    <div className="pb-36">
      <PageHeader label="Shelves" />
      <div className="mx-auto w-full max-w-6xl px-5">
        <h1 className="font-display rise-in mt-10 text-[3.2rem] leading-[0.95]">
          Choose
          <br />
          <em className="pl-8">a shelf.</em>
        </h1>
        <ul className="mt-12 grid gap-x-16 lg:grid-cols-2">
          {data.categories.map((category, i) => {
            const books = booksInCategory(data.books, category.id);
            return (
              <li key={category.id} className="border-t border-border">
                <Link
                  to="/category/$slug"
                  params={{ slug: category.slug }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-7"
                >
                  <span className="min-w-0">
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {String(i + 1).padStart(2, "0")} · {books.length}{" "}
                      {books.length === 1 ? "book" : "books"}
                    </span>
                    <span className="font-display mt-2 block text-[2.2rem] leading-none">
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
                          n === 0
                            ? "w-12 -rotate-6"
                            : n === 1
                              ? "-ml-5 w-14"
                              : "-ml-5 w-12 rotate-6"
                        }
                      />
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {data.categories.length === 0 && (
          <p className="mt-10 text-sm text-muted-foreground">No shelves have been added yet.</p>
        )}
      </div>
    </div>
  );
}
