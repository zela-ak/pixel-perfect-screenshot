import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { catalogQueryOptions } from "@/lib/catalog-query";
import { saveCatalog } from "@/lib/offline-store";
import { saveCovers } from "@/lib/offline-covers";
import { useOnline } from "@/hooks/use-online";

/** Also persists SSR-hydrated data: the browser query need not have fetched it itself. */
export function OfflineCatalogSync() {
  const { data } = useQuery(catalogQueryOptions);
  const online = useOnline();
  useEffect(() => {
    if (!data) return;
    void saveCatalog(data);
    if (online) void saveCovers(data);
  }, [data, online]);
  return null;
}
