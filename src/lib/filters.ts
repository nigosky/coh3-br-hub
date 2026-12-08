import {
  BASE_ELO,
  MIN_GAMES_PER_QUEUE,
  SECONDARY_BONUS_RATE,
} from './constants';
import { normalizeFaction } from './factions';
import { sanitizeSteamAvatarUrl } from './sanitize';
import type {
  ArrangedTeamsDatasetRaw,
  AvatarsDatasetRaw,
  BattlegroupsDatasetRaw,
  BgCandidateRaw,
  BgTitleTallyEntry,
  DailyAwardsRaw,
  DailyRecapDatasetRaw,
  FilteredArrangedTeam,
  FilteredArrangedTeamsDataset,
  FilteredBattlegroupsDataset,
  FilteredBgChampionEntry,
  FilteredDailyRecapDataset,
  FilteredSteamPlayersDataset,
  FilteredUnifiedDataset,
  FilteredUnifiedEntry,
  MatchOfTheDayRaw,
  PortalDataBundle,
  SanitizedAvatarsMap,
  SteamPlayersDatasetRaw,
  UnifiedRankingDatasetRaw,
} from '../types/data';

/**
 * Flag centralizada da política da v1:
 * Apenas contas principais são contabilizadas e exibidas no portal público.
 * Mantida em um único ponto para facilitar eventual reativação em versões futuras.
 */
export const INCLUDE_SMURFS = false;

const SMURF_ALIAS_RE = /\(\s*Smurf\s*:/i;

interface SmurfCandidateLike {
  profile_id?: number | null;
  is_smurf?: boolean | null;
  smurf_of?: string | null;
  alias?: string | null;
  original_alias?: string | null;
}

function hasSmurfAliasTag(raw: string | null | undefined): boolean {
  return typeof raw === 'string' && SMURF_ALIAS_RE.test(raw);
}

/**
 * Constrói a união de todos os profile_ids de contas secundárias (smurfs)
 * presentes em ranking_unificado_br.json e jogadores_br_steam.json.
 * Importante: nunca usa `current_alias` isolado para evitar colisão de nick
 * (ex.: conta principal `arc` vs. conta secundária homônima).
 */
export function buildSmurfProfileIdSet(
  unified?: UnifiedRankingDatasetRaw | null,
  steam?: SteamPlayersDatasetRaw | null,
): Set<number> {
  const ids = new Set<number>();

  const inspect = (rec: SmurfCandidateLike) => {
    const pid = rec.profile_id;
    if (typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 0) return;
    if (
      rec.is_smurf === true ||
      Boolean(rec.smurf_of && rec.smurf_of.trim().length > 0) ||
      hasSmurfAliasTag(rec.alias) ||
      hasSmurfAliasTag(rec.original_alias)
    ) {
      ids.add(pid);
    }
  };

  for (const row of unified?.rankings ?? []) inspect(row);
  for (const row of steam?.players ?? []) inspect(row);

  return ids;
}

/**
 * Detector 4-regras seguro contra colisões de nick.
 */
export function isSmurfRecord(
  record: SmurfCandidateLike | null | undefined,
  smurfIds: ReadonlySet<number>,
): boolean {
  if (!record) return false;
  if (record.is_smurf === true) return true;
  if (typeof record.smurf_of === 'string' && record.smurf_of.trim().length > 0) return true;
  if (typeof record.profile_id === 'number' && smurfIds.has(record.profile_id)) return true;
  if (hasSmurfAliasTag(record.alias) || hasSmurfAliasTag(record.original_alias)) return true;
  return false;
}

export function filterUnifiedRanking(
  dataset: UnifiedRankingDatasetRaw,
  smurfIds: ReadonlySet<number>,
  includeSmurfs = INCLUDE_SMURFS,
): FilteredUnifiedDataset {
  const rows = (dataset.rankings ?? []).filter(
    (entry) => includeSmurfs || !isSmurfRecord(entry, smurfIds),
  );

  const activeRaw = rows.filter((r) => !r.inactive_fallback);
  const inactiveRaw = rows.filter((r) => Boolean(r.inactive_fallback));

  const active: FilteredUnifiedEntry[] = activeRaw.map((entry, idx) => ({
    ...entry,
    displayRank: idx + 1,
    isInactive: false,
  }));

  const inactive: FilteredUnifiedEntry[] = inactiveRaw.map((entry, idx) => ({
    ...entry,
    displayRank: active.length + idx + 1,
    isInactive: true,
  }));

  const all = [...active, ...inactive];
  const antiCarryAdjustedCount = all.filter(
    (e) => typeof e.carry_sp_delta === 'number' && e.carry_sp_delta < 0,
  ).length;

  return {
    updatedAt: Number(dataset.updated_at) || 0,
    antiCarryVersion: dataset.anti_carry_version || 'v4_shared_anticarry',
    baseElo: Number(dataset.base_elo) || BASE_ELO,
    secondaryBonusRate:
      typeof dataset.secondary_bonus_rate === 'number'
        ? dataset.secondary_bonus_rate
        : SECONDARY_BONUS_RATE,
    minGamesPerQueue: Number(dataset.min_games_per_queue) || MIN_GAMES_PER_QUEUE,
    active,
    inactive,
    all,
    activeCount: active.length,
    inactiveCount: inactive.length,
    totalCount: all.length,
    antiCarryAdjustedCount,
  };
}

export function filterArrangedTeams2v2(
  dataset: ArrangedTeamsDatasetRaw,
  smurfIds: ReadonlySet<number>,
  includeSmurfs = INCLUDE_SMURFS,
): FilteredArrangedTeamsDataset {
  const filtered = (dataset.teams ?? []).filter((team) => {
    if (includeSmurfs) return true;
    if (team.has_smurf === true) return false;
    return !(team.players ?? []).some((p) => isSmurfRecord(p, smurfIds));
  });

  const teams: FilteredArrangedTeam[] = filtered.map((team, idx) => ({
    ...team,
    displayRank: idx + 1,
  }));

  const veteranosCount = teams.filter((t) => Boolean(t.has_veterano)).length;
  const allVeteranosCount = teams.filter((t) => Boolean(t.all_veteranos)).length;
  const maxAvgElo = teams.reduce((mx, t) => Math.max(mx, Number(t.avg_elo) || 0), 0);

  return {
    updatedAt: Number(dataset.updated_at) || 0,
    inactiveDaysCutoff: Number(dataset.inactive_days_cutoff) || 30,
    minTotalGames: Number(dataset.min_total_games) || 10,
    teams,
    totalCount: teams.length,
    veteranosCount,
    allVeteranosCount,
    maxAvgElo,
  };
}

export function filterSteamPlayers(
  dataset: SteamPlayersDatasetRaw,
  smurfIds: ReadonlySet<number>,
  includeSmurfs = INCLUDE_SMURFS,
): FilteredSteamPlayersDataset {
  const players = (dataset.players ?? []).filter(
    (player) => includeSmurfs || !isSmurfRecord(player, smurfIds),
  );
  return {
    updatedAt: Number(dataset.updated_at) || 0,
    players,
    totalCount: players.length,
  };
}

function isDailyAwardAliasExcluded(
  alias: string | null | undefined,
  profileId: number | null | undefined,
  smurfIds: ReadonlySet<number>,
): boolean {
  if (typeof profileId === 'number' && smurfIds.has(profileId)) return true;
  if (hasSmurfAliasTag(alias)) return true;
  return false;
}

export function filterDailyRecap(
  dataset: DailyRecapDatasetRaw,
  smurfIds: ReadonlySet<number>,
  includeSmurfs = INCLUDE_SMURFS,
): FilteredDailyRecapDataset {
  const rawPlayers = dataset.players ?? [];
  const players = rawPlayers.filter(
    (p) => includeSmurfs || !isSmurfRecord(p, smurfIds),
  );
  const excludedCount = rawPlayers.length - players.length;

  const totalWins = players.reduce((s, p) => s + (Number(p.wins) || 0), 0);
  const totalLosses = players.reduce((s, p) => s + (Number(p.losses) || 0), 0);
  const totalAppearances = totalWins + totalLosses;
  const overallWinRate =
    totalAppearances > 0 ? Math.round((totalWins * 100) / totalAppearances) : 0;
  const netCommunityElo = players.reduce((s, p) => s + (Number(p.elo_delta) || 0), 0);

  const rawAwards = dataset.awards ?? {
    mvp: null,
    marathoner: null,
    top_destroyer: null,
    hot_duo: null,
    br_derby: null,
  };

  const awards: DailyAwardsRaw = includeSmurfs
    ? rawAwards
    : {
        mvp:
          rawAwards.mvp &&
          !isDailyAwardAliasExcluded(rawAwards.mvp.alias, rawAwards.mvp.profile_id, smurfIds)
            ? rawAwards.mvp
            : null,
        marathoner:
          rawAwards.marathoner &&
          !isDailyAwardAliasExcluded(
            rawAwards.marathoner.alias,
            rawAwards.marathoner.profile_id,
            smurfIds,
          )
            ? rawAwards.marathoner
            : null,
        top_destroyer:
          rawAwards.top_destroyer &&
          !isDailyAwardAliasExcluded(
            rawAwards.top_destroyer.alias,
            rawAwards.top_destroyer.profile_id,
            smurfIds,
          )
            ? rawAwards.top_destroyer
            : null,
        hot_duo:
          rawAwards.hot_duo &&
          !(rawAwards.hot_duo.aliases ?? []).some((a) => hasSmurfAliasTag(a)) &&
          !(rawAwards.hot_duo.profile_ids ?? []).some((id) => smurfIds.has(id))
            ? rawAwards.hot_duo
            : null,
        br_derby:
          rawAwards.br_derby &&
          ![
            ...(rawAwards.br_derby.allies_vets ?? []),
            ...(rawAwards.br_derby.axis_vets ?? []),
          ].some((a) => hasSmurfAliasTag(a))
            ? rawAwards.br_derby
            : null,
      };

  let matchOfTheDay: MatchOfTheDayRaw | null = dataset.match_of_the_day ?? null;
  if (matchOfTheDay && !includeSmurfs) {
    const cleanAllies = (matchOfTheDay.allies_team ?? []).filter(
      (p) => !isSmurfRecord(p, smurfIds),
    );
    const cleanAxis = (matchOfTheDay.axis_team ?? []).filter(
      (p) => !isSmurfRecord(p, smurfIds),
    );
    matchOfTheDay = {
      ...matchOfTheDay,
      allies_team: cleanAllies,
      axis_team: cleanAxis,
    };
  }

  return {
    generatedAt: dataset.generated_at ?? 0,
    targetDateBrt: dataset.target_date_brt || '',
    summary: {
      totalUniqueMatches: Number(dataset.summary?.total_unique_matches) || 0,
      activeVeteranos: players.length,
      totalAppearances,
      totalWins,
      totalLosses,
      overallWinRate,
      totalCombatSeconds: Number(dataset.summary?.total_combat_seconds) || 0,
      netCommunityElo,
    },
    hadExcludedAccounts: excludedCount > 0,
    players,
    awards,
    matchOfTheDay,
  };
}

export function filterBattlegroupChampions(
  dataset: BattlegroupsDatasetRaw,
  smurfIds: ReadonlySet<number>,
  includeSmurfs = INCLUDE_SMURFS,
): FilteredBattlegroupsDataset {
  let championPromoted = false;

  const champions: FilteredBgChampionEntry[] = (dataset.champions ?? []).map((entry) => {
    const canonicalFaction = normalizeFaction(entry.faction) ?? 'american';
    if (includeSmurfs) {
      return { ...entry, canonicalFaction };
    }

    const cleanTop3: BgCandidateRaw[] = (entry.top3 ?? []).filter(
      (c) => !isSmurfRecord(c, smurfIds),
    );

    let champ =
      entry.champion && !isSmurfRecord(entry.champion, smurfIds) ? entry.champion : null;
    if (!champ && cleanTop3.length > 0) {
      champ = cleanTop3[0];
      championPromoted = true;
    } else if (entry.champion && !champ) {
      championPromoted = true;
    }

    let runnerUp =
      entry.runner_up &&
      !isSmurfRecord(entry.runner_up, smurfIds) &&
      entry.runner_up.profile_id !== champ?.profile_id
        ? entry.runner_up
        : null;
    if (!runnerUp) {
      runnerUp = cleanTop3.find((c) => c.profile_id !== champ?.profile_id) ?? null;
    }

    const prevAlias = hasSmurfAliasTag(entry.prev_champion_alias)
      ? ''
      : entry.prev_champion_alias;

    return {
      ...entry,
      canonicalFaction,
      champion: champ,
      runner_up: runnerUp,
      top3: cleanTop3,
      prev_champion_alias: prevAlias,
    };
  });

  const beltChanges = (dataset.belt_changes ?? []).filter((bc) => {
    if (includeSmurfs) return true;
    if (typeof bc.profile_id === 'number' && smurfIds.has(bc.profile_id)) return false;
    return !hasSmurfAliasTag(bc.new_champion) && !hasSmurfAliasTag(bc.prev_champion);
  });

  let titleTally: BgTitleTallyEntry[];
  if (includeSmurfs || !championPromoted) {
    titleTally = (dataset.title_tally ?? []).filter(
      (t) => includeSmurfs || (!smurfIds.has(t.profile_id) && !hasSmurfAliasTag(t.alias)),
    );
  } else {
    const counts = new Map<number, BgTitleTallyEntry>();
    for (const bg of champions) {
      const c = bg.champion;
      if (!c) continue;
      const prev = counts.get(c.profile_id);
      if (prev) {
        prev.titles += 1;
      } else {
        counts.set(c.profile_id, {
          profile_id: c.profile_id,
          alias: c.alias,
          category: c.category,
          is_veterano: Boolean(c.is_veterano),
          titles: 1,
        });
      }
    }
    titleTally = Array.from(counts.values()).sort(
      (a, b) => b.titles - a.titles || a.alias.localeCompare(b.alias, 'pt-BR'),
    );
  }

  return {
    generatedAt: dataset.generated_at ?? '',
    candidatesEvaluated: Number(dataset.candidates_evaluated) || 0,
    totalBattlegroups: Number(dataset.total_battlegroups) || champions.length,
    titleTally,
    beltChanges,
    champions,
  };
}

export function sanitizeAvatarsDataset(raw?: AvatarsDatasetRaw | null): SanitizedAvatarsMap {
  const byProfileId: Record<string, string> = {};
  const bySteamId: Record<string, string> = {};

  if (raw?.by_profile_id && typeof raw.by_profile_id === 'object') {
    for (const [key, val] of Object.entries(raw.by_profile_id)) {
      if (!/^\d{1,19}$/.test(key)) continue;
      const clean = sanitizeSteamAvatarUrl(val);
      if (clean) byProfileId[key] = clean;
    }
  }
  if (raw?.by_steam_id && typeof raw.by_steam_id === 'object') {
    for (const [key, val] of Object.entries(raw.by_steam_id)) {
      if (!/^7656119\d{10}$/.test(key)) continue;
      const clean = sanitizeSteamAvatarUrl(val);
      if (clean) bySteamId[key] = clean;
    }
  }

  return {
    updatedAt: Number(raw?.updated_at) || 0,
    byProfileId,
    bySteamId,
  };
}

export function buildPortalDataBundle(raw: {
  unified: UnifiedRankingDatasetRaw;
  teams: ArrangedTeamsDatasetRaw;
  battlegroups: BattlegroupsDatasetRaw;
  daily: DailyRecapDatasetRaw;
  steam: SteamPlayersDatasetRaw;
  avatars: AvatarsDatasetRaw | null;
}): PortalDataBundle {
  const smurfIds = buildSmurfProfileIdSet(raw.unified, raw.steam);
  const unified = filterUnifiedRanking(raw.unified, smurfIds);
  const teams = filterArrangedTeams2v2(raw.teams, smurfIds);
  const battlegroups = filterBattlegroupChampions(raw.battlegroups, smurfIds);
  const daily = filterDailyRecap(raw.daily, smurfIds);
  const steam = filterSteamPlayers(raw.steam, smurfIds);
  const avatars = sanitizeAvatarsDataset(raw.avatars);

  const mainProfileIds = new Set<number>();
  for (const r of unified.all) mainProfileIds.add(r.profile_id);
  for (const s of steam.players) mainProfileIds.add(s.profile_id);

  return {
    unified,
    teams,
    battlegroups,
    daily,
    steam,
    avatars,
    mainProfileIds,
  };
}
