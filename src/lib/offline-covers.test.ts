import { beforeEach, expect, it, vi } from "vitest";
import type { Catalog } from "./catalog";
import { loadCover, saveCovers } from "./offline-covers";

const store = new Map<string, Blob>();
vi.mock("idb-keyval", () => ({
  get: (key: string) => Promise.resolve(store.get(key)),
  set: (key: string, value: Blob) => {
    store.set(key, value);
    return Promise.resolve();
  },
}));
const catalog: Catalog = {
  books: ["one", "two"].map((id) => ({
    id,
    title: id,
    author: "Author",
    description: "",
    category_id: null,
    cover_url: `/api/covers/${id}.webp`,
    price: 15000,
    discount_price: null,
    offer_ends_at: null,
    is_featured: false,
    is_recommended: false,
    is_published: true,
    published_at: "2026-11-30T00:00:00Z",
    created_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
  })),
  categories: [],
  syncedAt: "2026-11-30T00:00:00Z",
};
beforeEach(() => {
  store.clear();
  vi.unstubAllGlobals();
});

it("saves every public cover even when its book has not been opened", async () => {
  const fetcher = vi
    .fn()
    .mockImplementation(() =>
      Promise.resolve(new Response("image", { headers: { "Content-Type": "image/webp" } })),
    );
  vi.stubGlobal("fetch", fetcher);
  await saveCovers(catalog);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect((await loadCover("/api/covers/two.webp"))?.type).toBe("image/webp");
  expect((await loadCover("/api/covers/two.webp"))?.size).toBe(5);
  await saveCovers(catalog);
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("never stores a non-image response as an offline cover", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(new Response("Not a cover", { headers: { "Content-Type": "text/html" } })),
  );
  await saveCovers(catalog);
  expect(await loadCover("/api/covers/one.webp")).toBeUndefined();
});
