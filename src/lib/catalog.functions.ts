import { createServerFn } from "@tanstack/react-start";

import { fetchCatalog } from "./catalog.server";

export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  // External hosts such as Vercel expose the public Vite values at build time even when the
  // unprefixed runtime values were not copied across. Both values are publishable, never secrets.
  const url = process.env["SUPABASE_URL"] ?? import.meta.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Catalogue backend is not configured");
  return fetchCatalog({ url, key });
});
