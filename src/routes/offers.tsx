import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";

import { OfferTicket } from "@/components/shop/BookRows";
import { CatalogError } from "@/components/shop/CatalogError";
import { PageHeader } from "@/components/shop/PageHeader";
import { offerBooks } from "@/lib/catalog";
import { catalogQueryOptions } from "@/lib/catalog-query";

const TITLE = "Special offers — NGESSI LIBRARY";
const DESCRIPTION = "Books currently at a reduced price at NGESSI LIBRARY.";

export const Route = createFileRoute("/offers")({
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
  component: Offers,
  errorComponent: ({ reset }: ErrorComponentProps) => <CatalogError reset={reset} />,
  notFoundComponent: () => null,
});

function Offers() {
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const offers = offerBooks(data.books);
  return (
    <div className="pb-36">
      <PageHeader label="Special offers" />
      <div className="mx-auto w-full max-w-6xl px-5">
        <h1 className="font-display rise-in mt-10 text-[3.2rem] leading-[0.95]">
          Good books,
          <br />
          <em className="pl-8">gentler prices.</em>
        </h1>
        {offers.length === 0 ? (
          <p className="mt-10 max-w-xs text-sm text-muted-foreground">
            There are no offers right now. Look in again soon.
          </p>
        ) : (
          <ul className="mt-20 grid gap-14 lg:grid-cols-2 lg:gap-x-8">
            {offers.map((book) => (
              <li key={book.id}>
                <OfferTicket book={book} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
