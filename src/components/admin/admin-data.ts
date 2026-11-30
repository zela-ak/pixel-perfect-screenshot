import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import type { Book, Category } from "@/lib/catalog";
import { resizeCover } from "@/lib/cover-upload";
import { slugify } from "@/lib/catalog";

// All owner actions go through the signed-in browser client: the database only accepts them
// from an account with the admin role.

export type BookFileInfo = { book_id: string; file_name: string; file_path: string };

export async function fetchAdminData() {
  const [books, categories, files] = await Promise.all([
    supabase.from("books").select("*").order("created_at", { ascending: false }),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("book_files").select("book_id, file_name, file_path"),
  ]);
  if (books.error) throw new Error(books.error.message);
  if (categories.error) throw new Error(categories.error.message);
  if (files.error) throw new Error(files.error.message);
  return { books: books.data, categories: categories.data, files: files.data as BookFileInfo[] };
}

export const bookFormSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title").max(200),
    author: z.string().trim().min(1, "Add the author").max(200),
    description: z.string().trim().max(6000),
    categoryId: z.string().nullable(),
    price: z.number().int("Use whole shillings").min(0, "Price can't be negative"),
    discountPrice: z.number().int("Use whole shillings").min(0).nullable(),
    offerEnds: z.string().nullable(),
    publishedOn: z.string().min(1, "Choose a date"),
    isFeatured: z.boolean(),
    isRecommended: z.boolean(),
    isPublished: z.boolean(),
  })
  .refine((v) => v.discountPrice == null || v.discountPrice < v.price, {
    message: "The discounted price must be lower than the price",
    path: ["discountPrice"],
  });

export type BookForm = z.infer<typeof bookFormSchema>;

function safeFileName(name: string) {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").slice(-120);
}

export async function saveBook(input: {
  existing: Book | null;
  form: BookForm;
  coverFile: File | null;
  bookFile: File | null;
  previousFilePath: string | null;
}) {
  const { existing, form, coverFile, bookFile, previousFilePath } = input;
  const id = existing?.id ?? crypto.randomUUID();

  let coverUrl = existing?.cover_url ?? null;
  if (coverFile) {
    const blob = await resizeCover(coverFile);
    const path = `${id}/${Date.now()}.webp`;
    const upload = await supabase.storage
      .from("covers")
      .upload(path, blob, { contentType: "image/webp" });
    if (upload.error) throw new Error(`The cover didn't upload: ${upload.error.message}`);
    coverUrl = `/api/covers/${path}`;
  }

  const row = {
    id,
    title: form.title,
    author: form.author,
    description: form.description,
    category_id: form.categoryId,
    price: form.price,
    discount_price: form.discountPrice,
    offer_ends_at: form.offerEnds ? new Date(`${form.offerEnds}T23:59:59`).toISOString() : null,
    published_at: new Date(`${form.publishedOn}T12:00:00`).toISOString(),
    is_featured: form.isFeatured,
    is_recommended: form.isRecommended,
    is_published: form.isPublished,
    cover_url: coverUrl,
  };
  const saved = existing
    ? await supabase.from("books").update(row).eq("id", id)
    : await supabase.from("books").insert(row);
  if (saved.error) throw new Error(saved.error.message);

  if (bookFile) {
    const path = `${id}/${Date.now()}-${safeFileName(bookFile.name)}`;
    const upload = await supabase.storage.from("book-files").upload(path, bookFile);
    if (upload.error) throw new Error(`The book file didn't upload: ${upload.error.message}`);
    const linked = await supabase.from("book_files").upsert({
      book_id: id,
      file_path: path,
      file_name: bookFile.name,
      file_size: bookFile.size,
    });
    if (linked.error) throw new Error(linked.error.message);
    if (previousFilePath) await supabase.storage.from("book-files").remove([previousFilePath]);
  }
}

export async function setBookFlag(
  id: string,
  flag: "is_published" | "is_featured" | "is_recommended",
  value: boolean,
) {
  const patch =
    flag === "is_published"
      ? { is_published: value }
      : flag === "is_featured"
        ? { is_featured: value }
        : { is_recommended: value };
  const { error } = await supabase.from("books").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

async function emptyFolder(bucket: "covers" | "book-files", folder: string) {
  const { data } = await supabase.storage.from(bucket).list(folder);
  if (data && data.length > 0) {
    await supabase.storage.from(bucket).remove(data.map((f) => `${folder}/${f.name}`));
  }
}

export async function deleteBook(id: string) {
  const { error } = await supabase.from("books").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await Promise.all([emptyFolder("covers", id), emptyFolder("book-files", id)]);
}

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Add a name").max(80),
  tagline: z.string().trim().max(160),
});

export async function saveCategory(input: {
  existing: Category | null;
  name: string;
  tagline: string;
  nextOrder: number;
}) {
  const parsed = categoryFormSchema.parse({ name: input.name, tagline: input.tagline });
  if (input.existing) {
    const { error } = await supabase
      .from("categories")
      .update({ name: parsed.name, tagline: parsed.tagline })
      .eq("id", input.existing.id);
    if (error) throw new Error(error.message);
    return;
  }
  const base = slugify(parsed.name) || "shelf";
  const { error } = await supabase.from("categories").insert({
    name: parsed.name,
    tagline: parsed.tagline,
    slug: `${base}-${Date.now().toString(36).slice(-4)}`,
    sort_order: input.nextOrder,
  });
  if (error) throw new Error(error.message);
}

/** Saves a new shelf order: each shelf takes its position in the list. */
export async function reorderCategories(ordered: Category[]) {
  for (const [index, category] of ordered.entries()) {
    if (category.sort_order === index + 1) continue;
    const { error } = await supabase
      .from("categories")
      .update({ sort_order: index + 1 })
      .eq("id", category.id);
    if (error) throw new Error(error.message);
  }
}

export async function deleteCategory(id: string) {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
