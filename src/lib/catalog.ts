import type { Tables } from "@/integrations/supabase/types";

export type Book = Tables<"books">;
export type Category = Tables<"categories">;
export type Catalog = { categories: Category[]; books: Book[]; syncedAt: string };

type Priced = Pick<Book, "price" | "discount_price" | "offer_ends_at">;

export type Pricing = {
  price: number;
  originalPrice: number | null;
  onOffer: boolean;
  percentOff: number;
};

/** An offer counts only while it has a lower price and has not expired. */
export function getPricing(book: Priced, now: Date = new Date()): Pricing {
  const discount = book.discount_price;
  const notExpired = !book.offer_ends_at || new Date(book.offer_ends_at).getTime() > now.getTime();
  if (discount != null && discount < book.price && notExpired) {
    return {
      price: discount,
      originalPrice: book.price,
      onOffer: true,
      percentOff: Math.round(((book.price - discount) / book.price) * 100),
    };
  }
  return { price: book.price, originalPrice: null, onOffer: false, percentOff: 0 };
}

export const CURRENCY_LABEL = "TSh";

export function formatPrice(amount: number): string {
  const whole = Math.round(amount).toString();
  return `${CURRENCY_LABEL} ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Matches books whose title or author contains every word of the query. */
export function searchBooks(books: Book[], query: string): Book[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  return books.filter((book) => {
    const haystack = `${normalize(book.title)} ${normalize(book.author)}`;
    return terms.every((term) => haystack.includes(term));
  });
}

export function featuredBooks(books: Book[]): Book[] {
  return books.filter((b) => b.is_featured);
}

export function recommendedBooks(books: Book[]): Book[] {
  return books.filter((b) => b.is_recommended);
}

export function newArrivals(books: Book[], limit = 6): Book[] {
  return [...books]
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
    .slice(0, limit);
}

export function offerBooks(books: Book[], now: Date = new Date()): Book[] {
  return books.filter((b) => getPricing(b, now).onOffer);
}

export function booksInCategory(books: Book[], categoryId: string): Book[] {
  return books.filter((b) => b.category_id === categoryId);
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function slugify(text: string): string {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
