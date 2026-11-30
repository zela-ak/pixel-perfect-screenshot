import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Catalog } from "./catalog";

const getCatalog = vi.fn<() => Promise<Catalog>>();
const loadCatalog = vi.fn<() => Promise<Catalog | undefined>>();
const saveCatalog = vi.fn<(c: Catalog) => Promise<void>>();

vi.mock("./catalog.functions", () => ({ getCatalog: () => getCatalog() }));
vi.mock("./offline-store", () => ({
  loadCatalog: () => loadCatalog(),
  saveCatalog: (c: Catalog) => saveCatalog(c),
}));

const saved: Catalog = { categories: [], books: [], syncedAt: "2026-11-29T00:00:00Z" };
const fresh: Catalog = { categories: [], books: [], syncedAt: "2026-11-30T00:00:00Z" };

describe("catalogue loading", () => {
  beforeEach(() => {
    getCatalog.mockReset();
    loadCatalog.mockReset();
    saveCatalog.mockReset().mockResolvedValue();
  });

  it("keeps a copy on the device after loading online", async () => {
    const { catalogQueryOptions } = await import("./catalog-query");
    getCatalog.mockResolvedValue(fresh);
    const result = await new QueryClient().fetchQuery(catalogQueryOptions);
    expect(result).toBe(fresh);
    expect(saveCatalog).toHaveBeenCalledWith(fresh);
  });

  it("shows the saved catalogue when there is no connection", async () => {
    const { catalogQueryOptions } = await import("./catalog-query");
    getCatalog.mockRejectedValue(new TypeError("Failed to fetch"));
    loadCatalog.mockResolvedValue(saved);
    const result = await new QueryClient().fetchQuery(catalogQueryOptions);
    expect(result).toBe(saved);
  });

  it("returns the saved catalogue immediately when the device reports offline", async () => {
    const { catalogQueryOptions } = await import("./catalog-query");
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    loadCatalog.mockResolvedValue(saved);
    try {
      expect(await new QueryClient().fetchQuery(catalogQueryOptions)).toBe(saved);
      expect(getCatalog).not.toHaveBeenCalled();
    } finally {
      online.mockRestore();
    }
  });

  it("fails when offline and nothing was ever saved", async () => {
    const { catalogQueryOptions } = await import("./catalog-query");
    getCatalog.mockRejectedValue(new TypeError("Failed to fetch"));
    loadCatalog.mockResolvedValue(undefined);
    await expect(new QueryClient().fetchQuery(catalogQueryOptions)).rejects.toThrow();
  });
});
