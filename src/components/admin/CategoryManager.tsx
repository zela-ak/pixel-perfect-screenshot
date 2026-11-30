import { useMutation } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Book, Category } from "@/lib/catalog";

import { deleteCategory, reorderCategories, saveCategory } from "./admin-data";
import type { Confirm } from "./AdminDesk";

type Props = {
  categories: Category[];
  books: Book[];
  refresh: () => void;
  askConfirm: (confirm: Confirm) => void;
};

export function CategoryManager({ categories, books, refresh, askConfirm }: Props) {
  const [form, setForm] = useState<{ existing: Category | null } | null>(null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const onError = (e: unknown) =>
    toast.error(e instanceof Error ? e.message : "That change wasn't saved");

  const open = (existing: Category | null) => {
    setForm({ existing });
    setName(existing?.name ?? "");
    setTagline(existing?.tagline ?? "");
  };

  const save = useMutation({
    mutationFn: saveCategory,
    onSuccess: () => {
      toast.success(form?.existing ? "Category updated" : "Category added");
      setForm(null);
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
    save.mutate({
      existing: form?.existing ?? null,
      name,
      tagline,
      nextOrder: categories.length + 1,
    });
  };

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">
          The order here is the order shelves appear in the library.
        </p>
        <Button className="rounded-full" onClick={() => open(null)}>
          <Plus aria-hidden /> Add category
        </Button>
      </div>

      <ol className="mt-5 grid gap-3 lg:grid-cols-2">
        {categories.map((category, index) => {
          const inShelf = books.filter((b) => b.category_id === category.id);
          const live = inShelf.filter((b) => b.is_published).length;
          return (
            <li
              key={category.id}
              className="glass-flat grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl p-3 pl-4"
            >
              <span
                className="font-display text-3xl leading-none text-muted-foreground"
                aria-hidden
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h3 className="font-display truncate text-xl leading-tight">{category.name}</h3>
                <p className="truncate text-xs text-muted-foreground">
                  {inShelf.length} {inShelf.length === 1 ? "book" : "books"} · {live} live
                  {category.tagline ? ` · ${category.tagline}` : ""}
                </p>
              </div>
              <div className="flex items-center">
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 rounded-full"
                      aria-label={`More for ${category.name}`}
                    >
                      <MoreHorizontal aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => open(category)}>
                      <Pencil aria-hidden /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() =>
                        askConfirm({
                          title: `Delete "${category.name}"?`,
                          body: "Its books stay in the library without a category.",
                          action: "Delete category",
                          run: () => remove.mutate(category.id),
                        })
                      }
                    >
                      <Trash2 aria-hidden /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ol>
      {categories.length === 0 && (
        <div className="glass-flat rounded-3xl p-8 text-center">
          <p className="font-display text-2xl">No categories yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add a shelf to group your books.</p>
        </div>
      )}

      <Dialog open={form !== null} onOpenChange={(next) => !next && setForm(null)}>
        <DialogContent className="glass-strong max-w-md rounded-3xl">
          <form onSubmit={submit} className="space-y-5">
            <DialogHeader>
              <DialogTitle className="font-display text-3xl font-normal">
                {form?.existing ? "Edit category" : "Add a category"}
              </DialogTitle>
              <DialogDescription>Shelves group books in the library.</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="category-name">Name</Label>
              <Input
                id="category-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                className="h-12 rounded-2xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category-tagline">Short line (optional)</Label>
              <Input
                id="category-tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                maxLength={160}
                className="h-12 rounded-2xl"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                className="rounded-full"
                onClick={() => setForm(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending} className="rounded-full px-6">
                {form?.existing ? "Save category" : "Add category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
