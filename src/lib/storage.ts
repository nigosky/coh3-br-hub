import { STORAGE_KEYS } from './constants';

export interface StoredPrefs {
  version: 1;
  pinnedProfileId: number | null;
  favoriteIds: number[];
}

export interface SwrEntry<T = unknown> {
  fetchedAt: number;
  source: 'live' | 'snapshot';
  payload: T;
}

export interface SwrCacheStore {
  version: 1;
  entries: Record<string, SwrEntry>;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readPrefs(): StoredPrefs {
  const storage = getStorage();
  if (!storage) return { version: 1, pinnedProfileId: null, favoriteIds: [] };
  try {
    const raw = storage.getItem(STORAGE_KEYS.prefs);
    if (!raw) return { version: 1, pinnedProfileId: null, favoriteIds: [] };
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const pinned =
      typeof parsed.pinnedProfileId === 'number' &&
      Number.isSafeInteger(parsed.pinnedProfileId) &&
      parsed.pinnedProfileId > 0
        ? parsed.pinnedProfileId
        : null;
    const favs = Array.isArray(parsed.favoriteIds)
      ? Array.from(
          new Set(
            parsed.favoriteIds.filter(
              (id): id is number =>
                typeof id === 'number' && Number.isSafeInteger(id) && id > 0,
            ),
          ),
        )
      : [];
    return { version: 1, pinnedProfileId: pinned, favoriteIds: favs };
  } catch {
    return { version: 1, pinnedProfileId: null, favoriteIds: [] };
  }
}

export function writePrefs(prefs: StoredPrefs): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
  } catch {
    // quota exceeded or private browsing — fail gracefully
  }
}

export function readSwrEntry<T>(key: string): SwrEntry<T> | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.swrCache);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SwrCacheStore>;
    if (parsed.version !== 1 || !parsed.entries || typeof parsed.entries !== 'object') {
      return null;
    }
    const entry = parsed.entries[key];
    if (
      !entry ||
      typeof entry.fetchedAt !== 'number' ||
      (entry.source !== 'live' && entry.source !== 'snapshot')
    ) {
      return null;
    }
    return entry as SwrEntry<T>;
  } catch {
    return null;
  }
}

export function writeSwrEntry<T>(key: string, entry: SwrEntry<T>): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const existingRaw = storage.getItem(STORAGE_KEYS.swrCache);
    let store: SwrCacheStore = { version: 1, entries: {} };
    if (existingRaw) {
      const parsed = JSON.parse(existingRaw) as Partial<SwrCacheStore>;
      if (parsed.version === 1 && parsed.entries && typeof parsed.entries === 'object') {
        store = { version: 1, entries: { ...parsed.entries } };
      }
    }
    store.entries[key] = entry;
    storage.setItem(STORAGE_KEYS.swrCache, JSON.stringify(store));
  } catch {
    // Clear stale SWR cache if quota is tight
    try {
      storage.removeItem(STORAGE_KEYS.swrCache);
    } catch {
      // ignore
    }
  }
}
