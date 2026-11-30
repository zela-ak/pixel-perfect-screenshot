import { describe, expect, it } from "vitest";

import { formatPrice, getPricing, searchBooks, type Book } from "./catalog";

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

describe("book pricing", () => {
  it("shows the original and the discounted price while an offer is active", () => {
    const pricing = getPricing(book({ price: 12000, discount_price: 9000 }), now);
    expect(pricing).toEqual({ price: 9000, originalPrice: 12000, onOffer: true, percentOff: 25 });
  });

  it("returns to normal pricing once the offer has expired", () => {
    const pricing = getPricing(
      book({ price: 12000, discount_price: 9000, offer_ends_at: "2026-11-29T00:00:00Z" }),
      now,
    );
    expect(pricing).toEqual({ price: 12000, originalPrice: null, onOffer: false, percentOff: 0 });
  });

  it("returns to normal pricing when the offer is removed", () => {
    expect(getPricing(book({ price: 12000, discount_price: null }), now).onOffer).toBe(false);
  });

  it("shows prices in Tanzanian Shillings", () => {
    expect(formatPrice(15000)).toBe("TSh 15,000");
  });
});

describe("book search", () => {
  const books = [
    book({ id: "1", title: "The Quiet Altar", author: "Neema Mwakyusa" }),
    book({ id: "2", title: "Lead From the Second Row", author: "Joseph Mushi" }),
  ];

  it("finds a book by its title", () => {
    expect(searchBooks(books, "quiet").map((b) => b.id)).toEqual(["1"]);
  });

  it("finds a book by its author", () => {
    expect(searchBooks(books, "mushi").map((b) => b.id)).toEqual(["2"]);
  });

  it("returns nothing for an empty search", () => {
    expect(searchBooks(books, "  ")).toEqual([]);
  });
});
