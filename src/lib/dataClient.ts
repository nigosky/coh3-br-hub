import {
  DATA_FILES,
  DEFAULT_DATA_BASE_URL,
  FETCH_TIMEOUT_MS,
  SWR_TTL_MS,
} from './constants';
import { buildPortalDataBundle } from './filters';
import { sanitizeDataBaseUrl } from './sanitize';
import { readSwrEntry, writeSwrEntry } from './storage';
import type {
  ArrangedTeamsDatasetRaw,
  AvatarsDatasetRaw,
  BattlegroupsDatasetRaw,
  DailyRecapDatasetRaw,
  DataSourceMode,
  PortalDataBundle,
  SteamPlayersDatasetRaw,
  UnifiedRankingDatasetRaw,
} from '../types/data';

type DatasetKey = keyof typeof DATA_FILES;

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function validateDataset(key: DatasetKey, payload: unknown): boolean {
  if (!isRecord(payload)) return false;
  switch (key) {
    case 'unified':
      return Array.isArray(payload.rankings);
    case 'teams':
      return Array.isArray(payload.teams);
    case 'battlegroups':
      return Array.isArray(payload.champions);
    case 'daily':
      return Array.isArray(payload.players) && isRecord(payload.summary);
    case 'steam':
      return Array.isArray(payload.players);
    case 'avatars':
      return isRecord(payload.by_profile_id) || isRecord(payload.by_steam_id);
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      cache: 'no-cache',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} for ${url}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

export interface LoadResult {
  bundle: PortalDataBundle;
  source: DataSourceMode;
  liveCount: number;
  snapshotCount: number;
  syncedAt: number;
}

async function fetchSingleDataset<T>(
  key: DatasetKey,
  liveBaseUrl: string,
  forceNetwork: boolean,
  optional = false,
): Promise<{ data: T | null; source: 'live' | 'snapshot' }> {
  const filename = DATA_FILES[key];
  const cached = !forceNetwork ? readSwrEntry<T>(filename) : null;
  if (cached && Date.now() - cached.fetchedAt < SWR_TTL_MS && validateDataset(key, cached.payload)) {
    return { data: cached.payload, source: cached.source };
  }

  // 1. Live fetch (GitHub raw / custom VITE_DATA_BASE_URL)
  const liveUrl = `${liveBaseUrl}/${filename}`;
  try {
    const livePayload = await fetchJsonWithTimeout(liveUrl);
    if (validateDataset(key, livePayload)) {
      writeSwrEntry(filename, {
        fetchedAt: Date.now(),
        source: 'live',
        payload: livePayload,
      });
      return { data: livePayload as T, source: 'live' };
    }
  } catch {
    // Fallback to stale live cache or bundled local snapshot
  }

  if (cached && cached.source === 'live' && validateDataset(key, cached.payload)) {
    return { data: cached.payload, source: 'live' };
  }

  // 2. Local bundled snapshot fallback (/data/<file>)
  try {
    const snapPayload = await fetchJsonWithTimeout(`/data/${filename}`, 6_000);
    if (validateDataset(key, snapPayload)) {
      writeSwrEntry(filename, {
        fetchedAt: Date.now(),
        source: 'snapshot',
        payload: snapPayload,
      });
      return { data: snapPayload as T, source: 'snapshot' };
    }
  } catch (err) {
    if (optional) {
      return { data: null, source: 'snapshot' };
    }
    throw err;
  }

  if (optional) {
    return { data: null, source: 'snapshot' };
  }
  throw new Error(`Snapshot inválido para ${filename}`);
}

export function getLiveDataBaseUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_DATA_BASE_URL as string | undefined)
      : undefined;
  return sanitizeDataBaseUrl(envUrl, DEFAULT_DATA_BASE_URL);
}

export async function loadPortalData(options?: {
  forceNetwork?: boolean;
  baseUrl?: string;
}): Promise<LoadResult> {
  const force = Boolean(options?.forceNetwork);
  const baseUrl = options?.baseUrl
    ? sanitizeDataBaseUrl(options.baseUrl, DEFAULT_DATA_BASE_URL)
    : getLiveDataBaseUrl();

  const [unified, teams, battlegroups, daily, steam, avatars] = await Promise.all([
    fetchSingleDataset<UnifiedRankingDatasetRaw>('unified', baseUrl, force),
    fetchSingleDataset<ArrangedTeamsDatasetRaw>('teams', baseUrl, force),
    fetchSingleDataset<BattlegroupsDatasetRaw>('battlegroups', baseUrl, force),
    fetchSingleDataset<DailyRecapDatasetRaw>('daily', baseUrl, force),
    fetchSingleDataset<SteamPlayersDatasetRaw>('steam', baseUrl, force),
    fetchSingleDataset<AvatarsDatasetRaw>('avatars', baseUrl, force, true),
  ]);

  if (!unified.data || !teams.data || !battlegroups.data || !daily.data || !steam.data) {
    throw new Error('Não foi possível carregar os arquivos de ranking.');
  }

  const coreSources = [
    unified.source,
    teams.source,
    battlegroups.source,
    daily.source,
    steam.source,
  ];
  const liveCount = coreSources.filter((s) => s === 'live').length;
  const snapshotCount = coreSources.length - liveCount;
  const source: DataSourceMode =
    liveCount === coreSources.length
      ? 'live'
      : liveCount === 0
        ? 'snapshot'
        : 'mixed';

  const bundle = buildPortalDataBundle({
    unified: unified.data,
    teams: teams.data,
    battlegroups: battlegroups.data,
    daily: daily.data,
    steam: steam.data,
    avatars: avatars.data,
  });

  return {
    bundle,
    source,
    liveCount,
    snapshotCount,
    syncedAt: Date.now(),
  };
}
