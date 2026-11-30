import { queryOptions } from "@tanstack/react-query";

import { getCatalog } from "./catalog.functions";
import { loadCatalog, saveCatalog } from "./offline-store";

/**
 * Network first, device copy as fallback: every successful load is saved locally, and when the
 * network fails the saved catalogue is returned instead of an error.
 */
export const catalogQueryOptions = queryOptions({
  queryKey: ["catalog"],
  queryFn: async () => {
    const inBrowser = typeof window !== "undefined";
    if (inBrowser && !navigator.onLine) {
      const saved = await loadCatalog();
      if (saved) return saved;
    }
    try {
      const fresh = await getCatalog();
      if (inBrowser) void saveCatalog(fresh);
      return fresh;
    } catch (error) {
      if (inBrowser) {
        const saved = await loadCatalog();
        if (saved) return saved;
      }
      throw error;
    }
  },
  staleTime: 60_000,
  gcTime: Infinity,
  retry: false,
  // Run even when the browser reports offline, so the device copy can answer.
  networkMode: "always",
});
