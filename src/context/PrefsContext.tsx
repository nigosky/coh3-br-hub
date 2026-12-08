import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { readPrefs, writePrefs } from '../lib/storage';
import { usePortalData } from './DataContext';

interface PrefsContextValue {
  pinnedProfileId: number | null;
  pinProfile: (id: number) => void;
  unpinProfile: () => void;
  favoriteIds: ReadonlySet<number>;
  toggleFavorite: (id: number) => void;
  isFavorite: (id: number) => boolean;
}

const PrefsContext = createContext<PrefsContextValue | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const { data } = usePortalData();
  const [pinnedProfileId, setPinnedProfileId] = useState<number | null>(
    () => readPrefs().pinnedProfileId,
  );
  const [favoriteList, setFavoriteList] = useState<number[]>(
    () => readPrefs().favoriteIds,
  );

  // Remove IDs que não pertencem a contas principais válidas (ex.: conta removida ou filtrada)
  useEffect(() => {
    if (!data) return;
    let changed = false;
    let nextPinned = pinnedProfileId;
    if (nextPinned !== null && !data.mainProfileIds.has(nextPinned)) {
      nextPinned = null;
      changed = true;
    }
    const nextFavs = favoriteList.filter((id) => data.mainProfileIds.has(id));
    if (nextFavs.length !== favoriteList.length) {
      changed = true;
    }
    if (changed) {
      setPinnedProfileId(nextPinned);
      setFavoriteList(nextFavs);
      writePrefs({ version: 1, pinnedProfileId: nextPinned, favoriteIds: nextFavs });
    }
  }, [data, pinnedProfileId, favoriteList]);

  const pinProfile = useCallback(
    (id: number) => {
      if (data && !data.mainProfileIds.has(id)) return;
      setPinnedProfileId(id);
      writePrefs({ version: 1, pinnedProfileId: id, favoriteIds: favoriteList });
    },
    [data, favoriteList],
  );

  const unpinProfile = useCallback(() => {
    setPinnedProfileId(null);
    writePrefs({ version: 1, pinnedProfileId: null, favoriteIds: favoriteList });
  }, [favoriteList]);

  const toggleFavorite = useCallback(
    (id: number) => {
      if (data && !data.mainProfileIds.has(id)) return;
      setFavoriteList((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        writePrefs({ version: 1, pinnedProfileId, favoriteIds: next });
        return next;
      });
    },
    [data, pinnedProfileId],
  );

  const favoriteIds = useMemo(() => new Set(favoriteList), [favoriteList]);

  const isFavorite = useCallback(
    (id: number) => favoriteIds.has(id),
    [favoriteIds],
  );

  const value = useMemo<PrefsContextValue>(
    () => ({
      pinnedProfileId,
      pinProfile,
      unpinProfile,
      favoriteIds,
      toggleFavorite,
      isFavorite,
    }),
    [pinnedProfileId, pinProfile, unpinProfile, favoriteIds, toggleFavorite, isFavorite],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsContextValue {
  const ctx = useContext(PrefsContext);
  if (!ctx) {
    throw new Error('usePrefs deve ser usado dentro de PrefsProvider');
  }
  return ctx;
}
