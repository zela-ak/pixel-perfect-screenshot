import { useMutation } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  FileWarning,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { BookCover } from "@/components/shop/BookCover";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BOOK_FILTERS, filterDeskBooks, type BookFilter } from "@/lib/admin-desk";
import { formatPrice, getPricing, type Book, type Category } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { deleteBook, setBookFlag } from "./admin-data";
import type { Confirm } from "./AdminDesk";

const FILTER_LABELS: Record<BookFilter, string> = {
  all: "All",
  live: "Live",
  hidden: "Hidden",
  featured: "Featured",
  recommended: "Recommended",
  offer: "On offer",
  nofile: "No file",
};

const ALL_CATEGORIES = "all";

type Props = {
  books: Book[];
  categories: Category[];
  withFile: ReadonlySet<string>;
  counts: Record<BookFilter, number>;
  onEdit: (book: Book) => void;
  onAdd: () => void;
  askConfirm: (confirm: Confirm) => void;
  refresh: () => void;
};

export function BookList({
  books,
  categories,
  withFile,
  counts,
  onEdit,
  onAdd,
  askConfirm,
  refresh,
}: Props) {
  const search = useSearch({ from: "/_authenticated/admin" });
  const navigate = useNavigate({ from: "/admin" });
  const filter = search.show ?? "all";
  const query = search.q ?? "";
  const categoryId = search.cat ?? null;

  const update = (next: { show?: BookFilter; q?: string; cat?: string | null }) =>
    void navigate({
      search: (prev) => {
        const merged = { ...prev };
        if ("show" in next) {
          if (!next.show || next.show === "all") delete merged.show;
          else merged.show = next.show;
        }
        if ("q" in next) {
          if (next.q) merged.q = next.q;
          else delete merged.q;
        }
        if ("cat" in next) {
          if (next.cat) merged.cat = next.cat;
          else delete merged.cat;
        }
        return merged;
      },
      replace: true,
    });

  const onError = (e: unknown) =>
    toast.error(e instanceof Error ? e.message : "That change wasn't saved");
  const flag = useMutation({
    mutationFn: (v: { id: string; flag: Parameters<typeof setBookFlag>[1]; value: boolean }) =>
      setBookFlag(v.id, v.flag, v.value),
    onSuccess: refresh,
    onError,
  });
  const remove = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      toast.success("Book deleted");
      refresh();
    },
    onError,
  });

  const shown = filterDeskBooks(books, { filter, query, categoryId, bookIdsWithFile: withFile });
  const categoryName = (id: string | null) =>
    categories.find((c) => c.id === id)?.name ?? "No category";
  const filtered = filter !== "all" || query !== "" || categoryId !== null;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search title or author"
            aria-label="Search books"
            className="h-12 rounded-full pl-11 pr-5"
          />
        </div>
        <Select
          value={categoryId ?? ALL_CATEGORIES}
          onValueChange={(v) => update({ cat: v === ALL_CATEGORIES ? null : v })}
        >
          <SelectTrigger className="h-12 rounded-full px-5" aria-label="Category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5"
        role="group"
        aria-label="Show"
      >
        {BOOK_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => update({ show: f })}
            className={cn(
              "flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border px-4 text-sm transition-colors",
              filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-muted",
            )}
          >
            {FILTER_LABELS[f]}
            <span className={cn("text-xs", filter === f ? "opacity-70" : "text-muted-foreground")}>
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex min-h-8 items-center justify-between gap-3 text-sm text-muted-foreground">
        <p aria-live="polite">
          {shown.length} {shown.length === 1 ? "book" : "books"}
        </p>
        {filtered && (
          <button
            type="button"
            className="flex items-center gap-1 underline-offset-4 hover:underline"
            onClick={() => update({ show: "all", q: "", cat: null })}
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Clear filters
          </button>
        )}
      </div>

      <ul className="mt-2 grid gap-3 lg:grid-cols-2">
        {shown.map((book) => {
          const pricing = getPricing(book);
          const hasFile = withFile.has(book.id);
          return (
            <li
              key={book.id}
              className={cn("glass-flat rounded-3xl p-3 pr-2", !book.is_published && "opacity-80")}
            >
              <div className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3">
                <button
                  type="button"
                  onClick={() => onEdit(book)}
                  aria-label={`Edit ${book.title}`}
                  className="rounded-lg"
                >
                  <BookCover book={book} className="w-13" />
                </button>
                <button type="button" onClick={() => onEdit(book)} className="min-w-0 text-left">
                  <span className="font-display block truncate text-xl leading-tight">
                    {book.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {book.author} · {categoryName(book.category_id)}
                  </span>
                  <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-semibold">{formatPrice(pricing.price)}</span>
                    {pricing.originalPrice != null && (
                      <span className="text-xs text-muted-foreground line-through">
                        {formatPrice(pricing.originalPrice)}
                      </span>
                    )}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <Switch
                    checked={book.is_published}
                    onCheckedChange={(value) =>
                      flag.mutate({ id: book.id, flag: "is_published", value })
                    }
                    aria-label={`Live in the library: ${book.title}`}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 rounded-full"
                        aria-label={`More for ${book.title}`}
                      >
                        <MoreHorizontal aria-hidden />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onSelect={() => onEdit(book)}>
                        <Pencil aria-hidden /> Edit details
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          flag.mutate({
                            id: book.id,
                            flag: "is_published",
                            value: !book.is_published,
                          })
                        }
                      >
                        {book.is_published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                        {book.is_published ? "Hide from library" : "Show in library"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          flag.mutate({
                            id: book.id,
                            flag: "is_featured",
                            value: !book.is_featured,
                          })
                        }
                      >
                        <Star aria-hidden />{" "}
                        {book.is_featured ? "Remove from Featured" : "Add to Featured"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          flag.mutate({
                            id: book.id,
                            flag: "is_recommended",
                            value: !book.is_recommended,
                          })
                        }
                      >
                        <Sparkles aria-hidden />{" "}
                        {book.is_recommended ? "Remove from Recommended" : "Add to Recommended"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onSelect={() =>
                          askConfirm({
                            title: `Delete "${book.title}"?`,
                            body: "The book, its cover and its file are removed for good.",
                            action: "Delete book",
                            run: () => remove.mutate(book.id),
                          })
                        }
                      >
                        <Trash2 aria-hidden /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5 pl-[4rem]">
                <Tag tone={book.is_published ? "live" : "muted"}>
                  {book.is_published ? "Live" : "Hidden"}
                </Tag>
                {book.is_featured && (
                  <Tag>
                    <Star aria-hidden /> Featured
                  </Tag>
                )}
                {book.is_recommended && (
                  <Tag>
                    <Sparkles aria-hidden /> Recommended
                  </Tag>
                )}
                {pricing.onOffer && <Tag tone="live">{pricing.percentOff}% off</Tag>}
                {!hasFile && (
                  <Tag tone="warn">
                    <FileWarning aria-hidden /> No file
                  </Tag>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {shown.length === 0 && (
        <div className="glass-flat mt-2 rounded-3xl p-8 text-center">
          <p className="font-display text-2xl">
            {books.length === 0 ? "No books yet" : "Nothing matches"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {books.length === 0
              ? "Add the first book to open the library."
              : "Try another word or filter."}
          </p>
          {books.length === 0 && (
            <Button className="mt-5 rounded-full" onClick={onAdd}>
              <Plus aria-hidden /> Add a book
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Tag({
  children,
  tone = "plain",
}: {
  children: ReactNode;
  tone?: "plain" | "live" | "muted" | "warn";
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[0.6875rem] font-semibold [&_svg]:h-3 [&_svg]:w-3",
        tone === "live" && "border-glow/50 text-glow",
        tone === "muted" && "border-border text-muted-foreground",
        tone === "warn" && "border-destructive/50 text-destructive",
        tone === "plain" && "border-border",
      )}
    >
      {children}
    </span>
  );
}
