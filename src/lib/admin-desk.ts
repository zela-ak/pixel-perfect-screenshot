import { getPricing, searchBooks, type Book } from "./catalog";

/** The owner desk's quick filters for the book list. */
export const BOOK_FILTERS = [
  "all",
  "live",
  "hidden",
  "featured",
  "recommended",
  "offer",
  "nofile",
] as const;
export type BookFilter = (typeof BOOK_FILTERS)[number];

export function isBookFilter(value: unknown): value is BookFilter {
  return typeof value === "string" && (BOOK_FILTERS as readonly string[]).includes(value);
}

export type DeskQuery = {
  filter: BookFilter;
  query: string;
  categoryId: string | null;
  bookIdsWithFile: ReadonlySet<string>;
  now?: Date;
};

function matchesFilter(book: Book, filter: BookFilter, hasFile: boolean, now: Date) {
  switch (filter) {
    case "live":
      return book.is_published;
    case "hidden":
      return !book.is_published;
    case "featured":
      return book.is_featured;
    case "recommended":
      return book.is_recommended;
    case "offer":
      return getPricing(book, now).onOffer;
    case "nofile":
      return !hasFile;
    default:
      return true;
  }
}

/** Books on the desk after the search text, category and quick filter are applied. */
export function filterDeskBooks(books: Book[], q: DeskQuery): Book[] {
  const now = q.now ?? new Date();
  const searched = q.query.trim() ? searchBooks(books, q.query) : books;
  return searched.filter(
    (book) =>
      (q.categoryId === null || book.category_id === q.categoryId) &&
      matchesFilter(book, q.filter, q.bookIdsWithFile.has(book.id), now),
  );
}

/** Counts shown on the desk's summary cards, one per quick filter. */
export function deskCounts(
  books: Book[],
  bookIdsWithFile: ReadonlySet<string>,
  now: Date = new Date(),
) {
  const counts = Object.fromEntries(BOOK_FILTERS.map((f) => [f, 0])) as Record<BookFilter, number>;
  for (const book of books) {
    for (const filter of BOOK_FILTERS) {
      if (matchesFilter(book, filter, bookIdsWithFile.has(book.id), now)) counts[filter] += 1;
    }
  }
  return counts;
}
