import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  BookCheck,
  BookDashed,
  BookOpen,
  EyeOff,
  FileWarning,
  Library,
  LogOut,
  Percent,
  Plus,
  Star,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { accountDestination } from "@/lib/account-destination";
import { deskCounts, type BookFilter } from "@/lib/admin-desk";
import type { Book } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { fetchAdminData } from "./admin-data";
import { BookEditor } from "./BookEditor";
import { BookList } from "./BookList";
import { CategoryManager } from "./CategoryManager";

export type Confirm = { title: string; body: string; action: string; run: () => void };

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
    <div className="min-h-full pb-28">
      <header className="glass-strong sticky top-0 z-20 border-x-0 border-t-0">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 pb-3 pt-safe">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Library className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="eyebrow truncate text-muted-foreground">NGESSI Library</p>
              <p className="font-display truncate text-2xl leading-none">Owner desk</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-11 w-11 rounded-full text-base font-semibold uppercase"
                aria-label="Account menu"
              >
                {userEmail.slice(0, 1) || "A"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="font-normal">
                <span className="block text-xs text-muted-foreground">Signed in as</span>
                <span className="block truncate">{userEmail}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/">
                  <BookOpen aria-hidden /> View library
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void signOut()}>
                <LogOut aria-hidden /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5">
        {role.isPending ? (
          <p className="mt-12 text-sm text-muted-foreground">Checking your access…</p>
        ) : role.data ? (
          <Desk />
        ) : (
          <p className="mt-12 text-sm text-muted-foreground">Opening the library…</p>
        )}
      </main>
    </div>
  );
}

function Desk() {
  const queryClient = useQueryClient();
  const search = useSearch({ from: "/_authenticated/admin" });
  const navigate = useNavigate({ from: "/admin" });
  const { data, isPending, error } = useQuery({
    queryKey: ["admin", "data"],
    queryFn: fetchAdminData,
  });
  const [editing, setEditing] = useState<{ book: Book | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "data"] });
    void queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const withFile = useMemo(() => new Set((data?.files ?? []).map((f) => f.book_id)), [data?.files]);
  const counts = useMemo(() => deskCounts(data?.books ?? [], withFile), [data?.books, withFile]);

  if (isPending) return <DeskSkeleton />;
  if (error || !data)
    return (
      <p className="mt-12 text-sm text-destructive">The catalogue didn't load. Reload the page.</p>
    );

  const tab = search.tab ?? "books";
  const showBooks = (show: BookFilter) =>
    void navigate({
      search: (prev) => {
        const { tab: _tab, show: _show, ...rest } = prev;
        return show === "all" ? rest : { ...rest, show };
      },
      replace: true,
    });

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <>
      <section className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{today}</p>
          <h1 className="font-display mt-1 text-4xl leading-none sm:text-5xl">Your catalogue</h1>
        </div>
        <Button
          className="h-11 rounded-full px-4 sm:px-6"
          onClick={() => setEditing({ book: null })}
        >
          <Plus aria-hidden /> Add a book
        </Button>
      </section>

      <section
        aria-label="Summary"
        className="no-scrollbar -mx-5 mt-5 flex gap-3 overflow-x-auto px-5 pb-1 lg:grid lg:grid-cols-6 lg:overflow-visible"
      >
        <Stat
          icon={<BookCheck />}
          label="Live"
          value={counts.live}
          hint={`of ${counts.all} books`}
          onClick={() => showBooks("live")}
          active={tab === "books" && search.show === "live"}
        />
        <Stat
          icon={<EyeOff />}
          label="Hidden"
          value={counts.hidden}
          hint="not in the library"
          onClick={() => showBooks("hidden")}
          active={tab === "books" && search.show === "hidden"}
        />
        <Stat
          icon={<Star />}
          label="Featured"
          value={counts.featured}
          hint="on the home screen"
          onClick={() => showBooks("featured")}
          active={tab === "books" && search.show === "featured"}
        />
        <Stat
          icon={<Percent />}
          label="On offer"
          value={counts.offer}
          hint="discount running"
          onClick={() => showBooks("offer")}
          active={tab === "books" && search.show === "offer"}
        />
        <Stat
          icon={<FileWarning />}
          label="No file"
          value={counts.nofile}
          hint="book file missing"
          onClick={() => showBooks("nofile")}
          active={tab === "books" && search.show === "nofile"}
          warn={counts.nofile > 0}
        />
        <Stat
          icon={<BookDashed />}
          label="Categories"
          value={data.categories.length}
          hint="shelves"
          onClick={() => void navigate({ search: { tab: "categories" }, replace: true })}
          active={tab === "categories"}
        />
      </section>

      <Tabs
        value={tab}
        onValueChange={(value) =>
          void navigate({
            search: value === "categories" ? { tab: "categories" } : {},
            replace: true,
          })
        }
        className="mt-5"
      >
        <TabsList className="glass-flat h-12 w-full rounded-full p-1 sm:w-auto">
          <TabsTrigger
            value="books"
            className="h-10 flex-1 rounded-full px-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:flex-none"
          >
            Books · {counts.all}
          </TabsTrigger>
          <TabsTrigger
            value="categories"
            className="h-10 flex-1 rounded-full px-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground sm:flex-none"
          >
            Categories · {data.categories.length}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="books" className="mt-5">
          <BookList
            books={data.books}
            categories={data.categories}
            withFile={withFile}
            counts={counts}
            onEdit={(book) => setEditing({ book })}
            onAdd={() => setEditing({ book: null })}
            askConfirm={setConfirm}
            refresh={refresh}
          />
        </TabsContent>

        <TabsContent value="categories" className="mt-5">
          <CategoryManager
            categories={data.categories}
            books={data.books}
            refresh={refresh}
            askConfirm={setConfirm}
          />
        </TabsContent>
      </Tabs>

      <BookEditor
        open={editing !== null}
        book={editing?.book ?? null}
        file={data.files.find((f) => f.book_id === editing?.book?.id) ?? null}
        categories={data.categories}
        onClose={() => setEditing(null)}
        onSaved={refresh}
      />

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                confirm?.run();
                setConfirm(null);
              }}
            >
              {confirm?.action ?? "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
  onClick,
  active,
  warn = false,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  hint: string;
  onClick: () => void;
  active: boolean;
  warn?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "glass-flat flex h-auto w-36 shrink-0 flex-col items-start gap-2 rounded-3xl p-3 text-left whitespace-normal lg:w-auto lg:p-4",
        active && "border-glow bg-accent",
      )}
    >
      <span
        className={cn(
          "grid h-8 w-8 place-items-center rounded-full bg-secondary [&_svg]:h-4 [&_svg]:w-4",
          warn ? "text-destructive" : "text-glow",
        )}
        aria-hidden
      >
        {icon}
      </span>
      <span>
        <span className="font-display block text-3xl leading-none lg:text-4xl">{value}</span>
        <span className="mt-1 block text-sm font-semibold">{label}</span>
        <span className="hidden text-xs text-muted-foreground lg:block">{hint}</span>
      </span>
    </Button>
  );
}

function DeskSkeleton() {
  return (
    <div className="mt-7 space-y-4" aria-label="Loading the catalogue">
      <div className="h-10 w-56 animate-pulse rounded-full bg-muted" />
      <div className="flex gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 w-36 animate-pulse rounded-3xl bg-muted" />
        ))}
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  );
}
