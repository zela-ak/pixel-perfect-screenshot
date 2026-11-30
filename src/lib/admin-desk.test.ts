import { describe, expect, it } from "vitest";

import { deskCounts, filterDeskBooks } from "./admin-desk";
import type { Book } from "./catalog";

const now = new Date("2026-11-30T12:00:00Z");

function book(overrides: Partial<Book>): Book {
  return {
    id: "1",
    title: "The Quiet Altar",
    author: "Neema Mwakyusa",
    description: "",
    cover_url: null,
    category_id: null,
    price: 15000,
    discount_price: null,
    offer_ends_at: null,
    is_featured: false,
    is_recommended: false,
    is_published: true,
    published_at: now.toISOString(),
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    ...overrides,
  };
}

const books = [
  book({ id: "a", title: "Lantern", is_published: true, is_featured: true, category_id: "c1" }),
  book({ id: "b", title: "Two Chairs", is_published: false, category_id: "c2" }),
  book({ id: "c", title: "Unhurried", discount_price: 9000, category_id: "c1" }),
  book({
    id: "d",
    title: "Old Offer",
    discount_price: 9000,
    offer_ends_at: "2026-11-01T00:00:00Z",
  }),
];
const withFile = new Set(["a", "c"]);
const base = {
  filter: "all" as const,
  query: "",
  categoryId: null,
  bookIdsWithFile: withFile,
  now,
};
const ids = (list: Book[]) => list.map((b) => b.id);

describe("owner desk filters", () => {
  it("hidden shows only unpublished books", () => {
    expect(ids(filterDeskBooks(books, { ...base, filter: "hidden" }))).toEqual(["b"]);
  });

  it("on offer leaves out expired offers", () => {
    expect(ids(filterDeskBooks(books, { ...base, filter: "offer" }))).toEqual(["c"]);
  });

  it("missing file lists books without an uploaded book file", () => {
    expect(ids(filterDeskBooks(books, { ...base, filter: "nofile" }))).toEqual(["b", "d"]);
  });

  it("combines the category, the search text and the quick filter", () => {
    const result = filterDeskBooks(books, {
      ...base,
      categoryId: "c1",
      query: "lan",
      filter: "live",
    });
    expect(ids(result)).toEqual(["a"]);
  });

  it("counts each quick filter", () => {
    const counts = deskCounts(books, withFile, now);
    expect(counts).toMatchObject({ all: 4, live: 3, hidden: 1, featured: 1, offer: 1, nofile: 2 });
  });
});
