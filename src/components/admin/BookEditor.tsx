import { useMutation } from "@tanstack/react-query";
import { FileText, ImageUp } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { BookCover } from "@/components/shop/BookCover";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice, getPricing, type Book, type Category } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { bookFormSchema, saveBook, type BookFileInfo } from "./admin-data";

type Props = {
  open: boolean;
  book: Book | null;
  file: BookFileInfo | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
};

const NO_CATEGORY = "none";
const today = () => new Date().toISOString().slice(0, 10);

function initial(book: Book | null) {
  return {
    title: book?.title ?? "",
    author: book?.author ?? "",
    description: book?.description ?? "",
    categoryId: book?.category_id ?? NO_CATEGORY,
    price: book ? String(book.price) : "",
    discountPrice: book?.discount_price != null ? String(book.discount_price) : "",
    offerEnds: book?.offer_ends_at ? book.offer_ends_at.slice(0, 10) : "",
    publishedOn: book ? book.published_at.slice(0, 10) : today(),
    isFeatured: book?.is_featured ?? false,
    isRecommended: book?.is_recommended ?? false,
    isPublished: book?.is_published ?? false,
  };
}

export function BookEditor({ open, book, file, categories, onClose, onSaved }: Props) {
  const [values, setValues] = useState(() => initial(book));
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [bookFile, setBookFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setValues(initial(book));
    setCoverFile(null);
    setBookFile(null);
    setErrors({});
  }, [open, book]);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: saveBook,
    onSuccess: () => {
      toast.success(book ? "Book updated" : "Book added");
      onSaved();
      onClose();
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "The book wasn't saved"),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = bookFormSchema.safeParse({
      title: values.title,
      author: values.author,
      description: values.description,
      categoryId: values.categoryId === NO_CATEGORY ? null : values.categoryId,
      price: values.price === "" ? Number.NaN : Number(values.price),
      discountPrice: values.discountPrice === "" ? null : Number(values.discountPrice),
      offerEnds: values.offerEnds || null,
      publishedOn: values.publishedOn,
      isFeatured: values.isFeatured,
      isRecommended: values.isRecommended,
      isPublished: values.isPublished,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "form");
        next[field] ??= field === "price" && values.price === "" ? "Add a price" : issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate({
      existing: book,
      form: parsed.data,
      coverFile,
      bookFile,
      previousFilePath: file?.file_path ?? null,
    });
  };

  const previewBook = {
    title: values.title || "Untitled",
    author: values.author || "Author",
    cover_url: coverPreview ?? book?.cover_url ?? null,
  };
  const error = (field: string) =>
    errors[field] ? <p className="text-xs text-destructive">{errors[field]}</p> : null;

  const priceNumber = Number(values.price);
  const discountNumber = values.discountPrice === "" ? null : Number(values.discountPrice);
  const pricePreview =
    values.price !== "" && Number.isFinite(priceNumber)
      ? getPricing({
          price: priceNumber,
          discount_price: discountNumber,
          offer_ends_at: values.offerEnds ? `${values.offerEnds}T23:59:59` : null,
        })
      : null;

  const field = "h-12 rounded-2xl";

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="glass-strong flex h-[100dvh] max-w-3xl flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl sm:border">
        <DialogHeader className="border-b border-border px-5 pb-4 pt-safe text-left sm:px-7 sm:pt-6">
          <DialogTitle className="font-display text-3xl font-normal">
            {book ? "Edit book" : "Add a book"}
          </DialogTitle>
          <DialogDescription>
            {values.isPublished
              ? "Live books appear in the library as soon as you save."
              : "Hidden books stay off the library until you make them live."}
          </DialogDescription>
        </DialogHeader>

        <form
          id="book-form"
          onSubmit={submit}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7"
          noValidate
        >
          <Section title="Cover and details">
            <div className="grid gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <label
                htmlFor="cover"
                className="group flex cursor-pointer flex-row items-center gap-4 sm:flex-col sm:items-start"
              >
                <BookCover book={previewBook} className="w-24 sm:w-32" />
                <span className="flex items-center gap-2 rounded-full border border-border px-3.5 py-2 text-xs font-semibold group-hover:bg-accent">
                  <ImageUp className="h-4 w-4" aria-hidden />{" "}
                  {book?.cover_url || coverFile ? "Change cover" : "Upload cover"}
                </span>
                <input
                  id="cover"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="title">Book title</Label>
                  <Input
                    id="title"
                    className={field}
                    value={values.title}
                    onChange={(e) => set("title", e.target.value)}
                  />
                  {error("title")}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    className={field}
                    value={values.author}
                    onChange={(e) => set("author", e.target.value)}
                  />
                  {error("author")}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="category">Category</Label>
                  <Select value={values.categoryId} onValueChange={(v) => set("categoryId", v)}>
                    <SelectTrigger id="category" className={field}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_CATEGORY}>No category</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={5}
                className="rounded-2xl"
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
              />
              {error("description")}
            </div>
          </Section>

          <Section title="Price and offer">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="price">Price (TSh)</Label>
                <Input
                  id="price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  className={field}
                  value={values.price}
                  onChange={(e) => set("price", e.target.value)}
                />
                {error("price")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="discount">Discounted price (TSh)</Label>
                <Input
                  id="discount"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="No offer"
                  className={field}
                  value={values.discountPrice}
                  onChange={(e) => set("discountPrice", e.target.value)}
                />
                {error("discountPrice")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="offer-ends">Offer ends</Label>
                <Input
                  id="offer-ends"
                  type="date"
                  className={field}
                  value={values.offerEnds}
                  onChange={(e) => set("offerEnds", e.target.value)}
                />
                <p className="text-xs text-muted-foreground">Empty means no end date.</p>
              </div>
            </div>
            {pricePreview && (
              <p className="rounded-2xl bg-muted px-4 py-3 text-sm" aria-live="polite">
                Customers pay <strong>{formatPrice(pricePreview.price)}</strong>
                {pricePreview.onOffer && pricePreview.originalPrice != null && (
                  <span className="text-muted-foreground">
                    {" "}
                    instead of {formatPrice(pricePreview.originalPrice)} · {pricePreview.percentOff}
                    % off
                  </span>
                )}
              </p>
            )}
          </Section>

          <Section title="File and arrival">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="text-sm font-medium">Digital book (PDF or EPUB)</span>
                <label
                  htmlFor="book-file"
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-input px-4 py-3 hover:bg-accent"
                >
                  <FileText className="h-5 w-5 shrink-0 text-glow" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {bookFile ? bookFile.name : file ? file.file_name : "Choose a file"}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {bookFile ? "New" : file ? "Replace" : "Private"}
                  </span>
                </label>
                <input
                  id="book-file"
                  type="file"
                  accept=".pdf,.epub,application/pdf,application/epub+zip"
                  className="sr-only"
                  onChange={(e) => setBookFile(e.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-muted-foreground">Kept private; never shown publicly.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="published-on">Arrival date</Label>
                <Input
                  id="published-on"
                  type="date"
                  className={field}
                  value={values.publishedOn}
                  onChange={(e) => set("publishedOn", e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  The newest dates show first in New Arrivals.
                </p>
                {error("publishedOn")}
              </div>
            </div>
          </Section>

          <Section title="Where it shows">
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["isPublished", "Live", "Visible in the library"],
                  ["isFeatured", "Featured", "Top of the home screen"],
                  ["isRecommended", "Recommended", "In the Recommended row"],
                ] as const
              ).map(([key, label, hint]) => (
                <label
                  key={key}
                  className={cn(
                    "flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3",
                    values[key] && "border-glow/60 bg-accent",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </span>
                  <Switch
                    checked={values[key]}
                    onCheckedChange={(checked) => set(key, checked)}
                    aria-label={label}
                  />
                </label>
              ))}
            </div>
          </Section>
        </form>

        <DialogFooter className="flex-row justify-end gap-2 border-t border-border px-5 py-4 sm:px-7">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="h-12 rounded-full px-5"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="book-form"
            disabled={mutation.isPending}
            className="h-12 flex-1 rounded-full px-7 sm:flex-none"
          >
            {mutation.isPending ? "Saving…" : book ? "Save changes" : "Add book"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-border bg-muted/40 p-4 sm:p-5">
      <h3 className="eyebrow text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}
