import { useMutation } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BookCover } from "@/components/shop/BookCover";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import type { Book, Category } from "@/lib/catalog";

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
    onError: (error) => toast.error(error instanceof Error ? error.message : "The book wasn't saved"),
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

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal">
            {book ? "Edit book" : "Add a book"}
          </DialogTitle>
          <DialogDescription>
            Published books appear in the library straight away.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
            <div className="space-y-2">
              <BookCover book={previewBook} className="w-28" />
              <Label htmlFor="cover" className="block text-xs text-muted-foreground">
                Book cover
              </Label>
              <Input
                id="cover"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                className="text-xs"
              />
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title">Book title</Label>
                <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} />
                {error("title")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="author">Author</Label>
                <Input id="author" value={values.author} onChange={(e) => set("author", e.target.value)} />
                {error("author")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="category">Category</Label>
                <Select value={values.categoryId} onValueChange={(v) => set("categoryId", v)}>
                  <SelectTrigger id="category">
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
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
            />
            {error("description")}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="price">Price (TSh)</Label>
              <Input
                id="price"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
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
                value={values.offerEnds}
                onChange={(e) => set("offerEnds", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Leave empty for no end date.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="book-file">Digital book file (PDF or EPUB)</Label>
              <Input
                id="book-file"
                type="file"
                accept=".pdf,.epub,application/pdf,application/epub+zip"
                onChange={(e) => setBookFile(e.target.files?.[0] ?? null)}
                className="text-xs"
              />
              <p className="truncate text-xs text-muted-foreground">
                {bookFile
                  ? `Will upload: ${bookFile.name}`
                  : file
                    ? `Current file: ${file.file_name}`
                    : "No file uploaded yet. Kept private."}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="published-on">Arrival date</Label>
              <Input
                id="published-on"
                type="date"
                value={values.publishedOn}
                onChange={(e) => set("publishedOn", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                The newest dates show first in New Arrivals.
              </p>
              {error("publishedOn")}
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl border border-border p-4 sm:grid-cols-3">
            {(
              [
                ["isPublished", "Published"],
                ["isFeatured", "Featured"],
                ["isRecommended", "Recommended"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                {label}
                <Switch checked={values[key]} onCheckedChange={(checked) => set(key, checked)} />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose} className="rounded-full">
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending} className="rounded-full px-7">
              {mutation.isPending ? "Saving…" : book ? "Save changes" : "Add book"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
