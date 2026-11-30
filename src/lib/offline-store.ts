import { get, set } from "idb-keyval";

import type { Catalog } from "./catalog";

const CATALOG_KEY = "ngessi-catalog-v1";

/** Saves the latest catalogue on the device so it can be browsed without internet. */
export async function saveCatalog(catalog: Catalog): Promise<void> {
  try {
    await set(CATALOG_KEY, catalog);
  } catch {
    // Storage can be unavailable (private mode, full disk); browsing online still works.
  }
}

export async function loadCatalog(): Promise<Catalog | undefined> {
  try {
    return await get<Catalog>(CATALOG_KEY);
  } catch {
    return undefined;
  }
}
