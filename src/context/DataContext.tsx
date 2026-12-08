import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loadPortalData } from '../lib/dataClient';
import { sanitizeCountryCode } from '../lib/sanitize';
import type {
  DataSourceMode,
  PlayerCrossRefBundle,
  PortalDataBundle,
} from '../types/data';

interface DataContextValue {
  data: PortalDataBundle | null;
  status: 'loading' | 'ready' | 'error';
  source: DataSourceMode;
  isRefreshing: boolean;
  lastSyncedAt: number | null;
  error: string | null;
  refresh: () => Promise<void>;
  getAvatarUrl: (profileId?: number | null, steamId?: string | null) => string | null;
  isMainProfile: (profileId: number) => boolean;
  getPlayerBundle: (profileId: number) => PlayerCrossRefBundle | null;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortalDataBundle | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [source, setSource] = useState<DataSourceMode>('snapshot');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const executeLoad = useCallback(async (forceNetwork: boolean) => {
    if (forceNetwork) {
      setIsRefreshing(true);
    }
    try {
      const result = await loadPortalData({ forceNetwork });
      setData(result.bundle);
      setSource(result.source);
      setLastSyncedAt(result.syncedAt);
      setError(null);
      setStatus('ready');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Erro inesperado ao carregar os rankings.';
      setError(message);
      setStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void executeLoad(false);
  }, [executeLoad]);

  const refresh = useCallback(async () => {
    await executeLoad(true);
  }, [executeLoad]);

  const getAvatarUrl = useCallback(
    (profileId?: number | null, steamId?: string | null): string | null => {
      if (!data) return null;
      if (typeof profileId === 'number' && profileId > 0) {
        const hit = data.avatars.byProfileId[String(profileId)];
        if (hit) return hit;
      }
      if (typeof steamId === 'string' && steamId.length > 0) {
        const hit = data.avatars.bySteamId[steamId];
        if (hit) return hit;
      }
      return null;
    },
    [data],
  );

  const isMainProfile = useCallback(
    (profileId: number): boolean => {
      if (!data) return false;
      return data.mainProfileIds.has(profileId);
    },
    [data],
  );

  const getPlayerBundle = useCallback(
    (profileId: number): PlayerCrossRefBundle | null => {
      if (!data || !data.mainProfileIds.has(profileId)) return null;
      const unified = data.unified.all.find((e) => e.profile_id === profileId) ?? null;
      const steam = data.steam.players.find((p) => p.profile_id === profileId) ?? null;
      if (!unified && !steam) return null;

      const battlegroupBelts = data.battlegroups.champions.filter(
        (bg) => bg.champion?.profile_id === profileId,
      );
      const teams2v2 = data.teams.teams.filter((t) =>
        t.players.some((p) => p.profile_id === profileId),
      );
      const dailyRecap =
        data.daily.players.find((p) => p.profile_id === profileId) ?? null;

      return {
        profileId,
        alias: unified?.alias || steam?.alias || `Jogador ${profileId}`,
        currentAlias: unified?.current_alias || steam?.current_alias,
        originalAlias: unified?.original_alias || steam?.original_alias,
        steamId: unified?.steam_id || steam?.steam_id,
        country: sanitizeCountryCode(unified?.country || steam?.country || 'br'),
        isExpat: Boolean(unified?.is_expat || (steam?.country && steam.country.toLowerCase() !== 'br')),
        isVeterano: Boolean(unified?.is_custom ?? steam?.is_custom ?? true),
        unified,
        steam,
        battlegroupBelts,
        teams2v2,
        dailyRecap,
        dailyDateBrt: data.daily.targetDateBrt,
      };
    },
    [data],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      status,
      source,
      isRefreshing,
      lastSyncedAt,
      error,
      refresh,
      getAvatarUrl,
      isMainProfile,
      getPlayerBundle,
    }),
    [
      data,
      status,
      source,
      isRefreshing,
      lastSyncedAt,
      error,
      refresh,
      getAvatarUrl,
      isMainProfile,
      getPlayerBundle,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function usePortalData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('usePortalData deve ser usado dentro de DataProvider');
  }
  return ctx;
}
