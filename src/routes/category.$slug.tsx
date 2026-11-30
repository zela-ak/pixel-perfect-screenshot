import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";

import { BookFeature } from "@/components/shop/BookRows";
import { CatalogError } from "@/components/shop/CatalogError";
import { PageHeader } from "@/components/shop/PageHeader";
import { booksInCategory } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ context, params }) => {
    const catalog = await context.queryClient.ensureQueryData(catalogQueryOptions);
    const category = catalog.categories.find((c) => c.slug === params.slug);
    return { name: category?.name ?? null, tagline: category?.tagline ?? null };
  },
  head: ({ loaderData }) => {
    const title = loaderData?.name ? `${loaderData.name} — NGESSI LIBRARY` : "NGESSI LIBRARY";
    const description = loaderData?.tagline || "Books on this shelf at NGESSI LIBRARY.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData?.name ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: CategoryPage,
  errorComponent: ({ reset }: ErrorComponentProps) => <CatalogError reset={reset} />,
  notFoundComponent: () => null,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const category = data.categories.find((c) => c.slug === slug);
  const books = category ? booksInCategory(data.books, category.id) : [];

  return (
    <div className="pb-36">
      <PageHeader label="Shelf" />
      <div className="mx-auto w-full max-w-6xl px-5">
        {!category ? (
          <div className="pt-16">
            <h1 className="font-display text-4xl">This shelf isn't here</h1>
            <Link to="/categories" className="mt-4 inline-block underline underline-offset-4">
              See all shelves
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display rise-in mt-10 text-[3.2rem] leading-[0.95]">
              {category.name}
            </h1>
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              {category.tagline} {books.length} {books.length === 1 ? "book" : "books"}.
            </p>
            <ul className="mt-12 grid gap-14 lg:grid-cols-2 lg:gap-x-20">
              {books.map((book, i) => (
                <li key={book.id}>
                  <BookFeature book={book} flip={i % 2 === 1} priority={i === 0} />
                </li>
              ))}
            </ul>
            {books.length === 0 && (
              <p className="mt-10 text-sm text-muted-foreground">
                No books on this shelf yet. New titles arrive often.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
