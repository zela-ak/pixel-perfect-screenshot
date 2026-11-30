import { get, set } from "idb-keyval";
import type { Catalog } from "./catalog";

const key = (url: string) => `ngessi-cover-v1:${url}`;

export async function loadCover(url: string): Promise<Blob | undefined> {
  try {
    return await get<Blob>(key(url));
  } catch {
    return undefined;
  }
}

/** Public cover images only, never private digital book files. */
export async function saveCovers(catalog: Catalog): Promise<void> {
  const urls = [
    ...new Set(catalog.books.map((b) => b.cover_url).filter((u): u is string => Boolean(u))),
  ];
  let index = 0;
  const worker = async () => {
    while (index < urls.length) {
      const url = urls[index++];
      if (!url) continue;
      try {
        if (await loadCover(url)) continue;
        const response = await fetch(url);
        if (!response.ok) continue;
        const blob = await response.blob();
        if (!blob.type.startsWith("image/")) continue;
        await set(key(url), blob);
      } catch {
        // A missing cover or full device storage must not block browsing.
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}
