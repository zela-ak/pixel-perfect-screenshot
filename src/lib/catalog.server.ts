import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { Catalog } from "./catalog";

/** Public catalogue read: published books and categories only, as an anonymous visitor. */
export async function fetchCatalog(config: { url: string; key: string }): Promise<Catalog> {
  const { url, key } = config;

  const supabasePublic = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const [categories, books] = await Promise.all([
    supabasePublic.from("categories").select("*").order("sort_order", { ascending: true }),
    supabasePublic
      .from("books")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false }),
  ]);
  if (categories.error) throw new Error(categories.error.message);
  if (books.error) throw new Error(books.error.message);

  return {
    categories: categories.data,
    books: books.data,
    syncedAt: new Date().toISOString(),
  };
}
