import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BookCover } from "@/components/shop/BookCover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, getPricing, type Book, type Category } from "@/lib/catalog";
import { accountDestination } from "@/lib/account-destination";

import {
  deleteBook,
  deleteCategory,
  fetchAdminData,
  reorderCategories,
  saveCategory,
  setBookFlag,
} from "./admin-data";
import { BookEditor } from "./BookEditor";

type Confirm = { title: string; body: string; run: () => void };

export function AdminDesk({ userId, userEmail }: { userId: string; userEmail: string }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const role = useQuery({
    queryKey: ["admin", "role", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });

  // Any other account sees the same library as everyone, so send it there.
  const notOwner = role.data !== undefined && accountDestination(role.data) === "/";
  useEffect(() => {
    if (!notOwner) return;
    void navigate({ to: "/", replace: true });
  }, [notOwner, navigate]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-20 pt-safe">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="eyebrow text-muted-foreground">NGESSI Library</p>
          <h1 className="font-display mt-2 text-5xl leading-none">Owner desk</h1>
          <p className="mt-2 truncate text-sm text-muted-foreground">{userEmail}</p>
        </div>
        <div className="flex flex-col items-end gap-2 sm:flex-row">
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/">View library</Link>
          </Button>
          <Button variant="ghost" className="rounded-full" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </header>

      {role.isPending ? (
        <p className="mt-12 text-sm text-muted-foreground">Checking your access…</p>
      ) : role.data ? (
        <Desk />
      ) : (
        <p className="mt-12 text-sm text-muted-foreground">Opening the library…</p>
      )}
    </div>
  );
}

function Desk() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ["admin", "data"], queryFn: fetchAdminData });
  const [editing, setEditing] = useState<{ book: Book | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "data"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };
  const onError = (e: unknown) =>
    toast.error(e instanceof Error ? e.message : "That change wasn't saved");

  const flag = useMutation({
    mutationFn: (v: { id: string; flag: Parameters<typeof setBookFlag>[1]; value: boolean }) =>
      setBookFlag(v.id, v.flag, v.value),
    onSuccess: refresh,
    onError,
  });
  const removeBook = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      toast.success("Book deleted");
      refresh();
    },
    onError,
  });

  if (isPending) return <p className="mt-12 text-sm text-muted-foreground">Loading the catalogue…</p>;
  if (error || !data)
    return <p className="mt-12 text-sm text-destructive">The catalogue didn't load. Reload the page.</p>;

  const { books, categories, files } = data;
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "No category";

  return (
    <>
      <Tabs defaultValue="books" className="mt-10">
        <TabsList>
          <TabsTrigger value="books">Books ({books.length})</TabsTrigger>
          <TabsTrigger value="categories">Categories ({categories.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="books" className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-md text-sm text-muted-foreground">
              Featured, Recommended and offers show on the home screen. New Arrivals follow the
              arrival date.
            </p>
            <Button className="rounded-full" onClick={() => setEditing({ book: null })}>
              <Plus aria-hidden /> Add a book
            </Button>
          </div>

          <ul className="mt-6 space-y-3">
            {books.map((book) => {
              const pricing = getPricing(book);
              const hasFile = files.some((f) => f.book_id === book.id);
              return (
                <li key={book.id} className="glass-flat rounded-3xl p-4">
                  <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-4">
                    <BookCover book={book} className="w-14" />
                    <div className="min-w-0">
                      <h3 className="font-display truncate text-2xl leading-tight">{book.title}</h3>
                      <p className="truncate text-sm text-muted-foreground">
                        {book.author} · {categoryName(book.category_id)}
                      </p>
                      <p className="mt-1 text-sm">
                        {formatPrice(pricing.price)}
                        {pricing.originalPrice != null && (
                          <span className="text-muted-foreground">
                            {" "}
                            (offer, was {formatPrice(pricing.originalPrice)})
                          </span>
                        )}
                        {!hasFile && <span className="text-muted-foreground"> · no book file yet</span>}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 rounded-full"
                        aria-label={`Edit ${book.title}`}
                        onClick={() => setEditing({ book })}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11 rounded-full"
                        aria-label={`Delete ${book.title}`}
                        onClick={() =>
                          setConfirm({
                            title: `Delete "${book.title}"?`,
                            body: "The book, its cover and its file are removed for good.",
                            run: () => removeBook.mutate(book.id),
                          })
                        }
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3">
                    {(
                      [
                        ["is_published", "Published"],
                        ["is_featured", "Featured"],
                        ["is_recommended", "Recommended"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex min-h-11 items-center gap-2.5 text-sm">
                        <Switch
                          checked={book[key]}
                          onCheckedChange={(value) => flag.mutate({ id: book.id, flag: key, value })}
                          aria-label={`${label}: ${book.title}`}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          {books.length === 0 && (
            <p className="mt-8 text-sm text-muted-foreground">No books yet. Add the first one.</p>
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-6">
          <CategoryManager
            categories={categories}
            books={books}
            refresh={refresh}
            askConfirm={setConfirm}
          />
        </TabsContent>
      </Tabs>

      <BookEditor
        open={editing !== null}
        book={editing?.book ?? null}
        file={files.find((f) => f.book_id === editing?.book?.id) ?? null}
        categories={categories}
        onClose={() => setEditing(null)}
        onSaved={refresh}
      />

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirm?.run();
                setConfirm(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function CategoryManager({
  categories,
  books,
  refresh,
  askConfirm,
}: {
  categories: Category[];
  books: Book[];
  refresh: () => void;
  askConfirm: (confirm: Confirm) => void;
}) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const onError = (e: unknown) =>
    toast.error(e instanceof Error ? e.message : "That change wasn't saved");

  const save = useMutation({
    mutationFn: saveCategory,
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category added");
      setEditing(null);
      setName("");
      setTagline("");
      refresh();
    },
    onError,
  });
  const reorder = useMutation({ mutationFn: reorderCategories, onSuccess: refresh, onError });
  const remove = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      toast.success("Category deleted");
      refresh();
    },
    onError,
  });

  const move = (index: number, by: -1 | 1) => {
    const target = index + by;
    const ordered = [...categories];
    const moving = ordered[index];
    const other = ordered[target];
    if (!moving || !other) return;
    ordered[index] = other;
    ordered[target] = moving;
    reorder.mutate(ordered);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Add a name for the category");
      return;
    }
    save.mutate({ existing: editing, name, tagline, nextOrder: categories.length + 1 });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ul className="space-y-3">
        {categories.map((category, index) => (
          <li
            key={category.id}
            className="glass-flat grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-3xl p-4"
          >
            <div className="min-w-0">
              <h3 className="font-display truncate text-2xl leading-tight">{category.name}</h3>
              <p className="truncate text-sm text-muted-foreground">
                {books.filter((b) => b.category_id === category.id).length} books
                {category.tagline ? ` · ${category.tagline}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full"
                aria-label={`Move ${category.name} up`}
                disabled={index === 0 || reorder.isPending}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full"
                aria-label={`Move ${category.name} down`}
                disabled={index === categories.length - 1 || reorder.isPending}
                onClick={() => move(index, 1)}
              >
                <ArrowDown aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full"
                aria-label={`Edit ${category.name}`}
                onClick={() => {
                  setEditing(category);
                  setName(category.name);
                  setTagline(category.tagline);
                }}
              >
                <Pencil aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full"
                aria-label={`Delete ${category.name}`}
                onClick={() =>
                  askConfirm({
                    title: `Delete "${category.name}"?`,
                    body: "Its books stay in the library without a category.",
                    run: () => remove.mutate(category.id),
                  })
                }
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          </li>
        ))}
        {categories.length === 0 && (
          <li className="text-sm text-muted-foreground">No categories yet.</li>
        )}
      </ul>

      <form onSubmit={submit} className="glass-flat h-fit space-y-4 rounded-3xl p-5">
        <h3 className="font-display text-2xl">{editing ? "Edit category" : "Add a category"}</h3>
        <div className="space-y-1.5">
          <Label htmlFor="category-name">Name</Label>
          <Input id="category-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="category-tagline">Short line (optional)</Label>
          <Input
            id="category-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            maxLength={160}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending} className="rounded-full">
            {editing ? "Save category" : "Add category"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              onClick={() => {
                setEditing(null);
                setName("");
                setTagline("");
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
