import type { GameMode } from '../lib/constants';
import type { CanonicalFaction, FactionSide } from '../lib/factions';

export interface UnifiedRankingEntryRaw {
  profile_id: number;
  alias: string;
  current_alias?: string;
  original_alias?: string;
  steam_id?: string;
  smurf_of?: string;
  is_smurf?: boolean;
  country?: string;
  is_expat?: boolean;
  skill_points: number;
  raw_skill_points: number;
  carry_mult: number;
  carry_risk: number;
  carry_sp_delta: number;
  carry_2v2_share?: number;
  avg_ally_elo_gap?: number;
  anchor_mode: GameMode | '';
  anchor_score: number;
  bonus_score: number;
  mode_max_elos: Partial<Record<GameMode, number>>;
  mode_effective_elos?: Partial<Record<GameMode, number>>;
  mode_best_factions?: Partial<Record<GameMode, string>>;
  mode_weighted_scores?: Partial<Record<GameMode, number>>;
  valid_modes_count: number;
  max_elo: number;
  streak?: number;
  wins: number;
  losses: number;
  total: number;
  ratio: number;
  last_match_date: number;
  is_custom?: boolean;
  is_br_roster?: boolean;
  inactive_fallback?: boolean;
  coh3stats_url?: string;
  br_rank: number;
}

export interface UnifiedRankingDatasetRaw {
  updated_at: number;
  methodology?: string;
  anti_carry_version?: string;
  anti_carry_adjusted_players?: number;
  games_scope?: string;
  formula?: string;
  mode_weights?: Record<GameMode, number>;
  base_elo?: number;
  secondary_bonus_rate?: number;
  min_games_per_queue?: number;
  total_players?: number;
  active_players?: number;
  inactive_players?: number;
  smurf_accounts_count?: number;
  rankings: UnifiedRankingEntryRaw[];
}

export interface FilteredUnifiedEntry extends UnifiedRankingEntryRaw {
  displayRank: number;
  isInactive: boolean;
}

export interface FilteredUnifiedDataset {
  updatedAt: number;
  antiCarryVersion: string;
  baseElo: number;
  secondaryBonusRate: number;
  minGamesPerQueue: number;
  active: FilteredUnifiedEntry[];
  inactive: FilteredUnifiedEntry[];
  all: FilteredUnifiedEntry[];
  activeCount: number;
  inactiveCount: number;
  totalCount: number;
  antiCarryAdjustedCount: number;
}

export interface TeamPlayerRaw {
  profile_id: number;
  steam_id?: string;
  alias: string;
  current_alias?: string;
  original_alias?: string;
  country?: string;
  is_expat?: boolean;
  is_veterano?: boolean;
  smurf_of?: string;
  is_smurf?: boolean;
}

export interface ArrangedTeamRaw {
  pair_key: string;
  team_ids?: number[];
  players: TeamPlayerRaw[];
  sides: FactionSide[];
  avg_elo: number;
  axis_elo: number | null;
  allies_elo: number | null;
  wins: number;
  losses: number;
  total: number;
  ratio: number;
  streak: number;
  last_match_date: number;
  veteranos_count: number;
  has_veterano: boolean;
  all_veteranos: boolean;
  has_smurf?: boolean;
  inactive_fallback?: boolean;
  coh3stats_url?: string;
  br_rank: number;
}

export interface ArrangedTeamsDatasetRaw {
  updated_at: number;
  source?: string;
  mode?: string;
  inactive_days_cutoff?: number;
  min_games_per_side?: number;
  min_total_games?: number;
  top_n_limit?: number;
  total_teams?: number;
  active_teams?: number;
  veteranos_teams_count?: number;
  teams: ArrangedTeamRaw[];
}

export interface FilteredArrangedTeam extends ArrangedTeamRaw {
  displayRank: number;
}

export interface FilteredArrangedTeamsDataset {
  updatedAt: number;
  inactiveDaysCutoff: number;
  minTotalGames: number;
  teams: FilteredArrangedTeam[];
  totalCount: number;
  veteranosCount: number;
  allVeteranosCount: number;
  maxAvgElo: number;
}

export interface BgCandidateRaw {
  profile_id: number;
  steam_id?: string;
  alias: string;
  live_alias?: string;
  original_alias?: string;
  country?: string;
  category?: string;
  is_veterano?: boolean;
  is_smurf?: boolean;
  smurf_of?: string;
  score: number;
  eff_elo: number;
  fac_raw_elo?: number;
  fac_mode: string;
  best_12_elo?: number;
  best_12_mode?: string;
  cohdb_rating?: number;
  avg_enemy_adj_elo?: number;
  days_inactive_fac?: number;
  activity_mult?: number;
  carry_mult: number;
  carry_risk?: number;
  carry_2v2_share?: number;
  avg_ally_elo_gap?: number;
  dmg_vs_ally?: number;
  wins: number;
  losses: number;
  selections: number;
  win_rate: number;
  bayes_win_rate?: number;
  l30_wins: number;
  l30_losses: number;
  l30_win_rate?: number;
  apm: number;
  dmg_pm?: number;
  dmg_ratio?: number;
  kd?: number;
  net_wipes?: number;
  veh_kd?: number;
  combat_score?: number;
  pcap_ratio?: number;
  pcap_vs_enemy?: number;
  precap_pm?: number;
  net_cap_pm?: number;
  upset_wins: number;
  upset_opps: number;
  upset_win_rate?: number;
  bayes_upset_wr?: number;
  upset_avg_gap?: number;
  stomp_win_rate?: number;
  belt_status?: string;
  streak_weeks?: number;
  prev_champion_alias?: string;
}

export interface BgTitleTallyEntry {
  profile_id: number;
  alias: string;
  category?: string;
  is_veterano: boolean;
  titles: number;
}

export interface BgBeltChangeEntry {
  faction_short: string;
  short_name: string;
  new_champion: string;
  prev_champion: string;
  score: number;
  profile_id?: number;
}

export interface BgChampionEntryRaw {
  faction: string;
  faction_label: string;
  faction_short: string;
  side: FactionSide;
  bg_name: string;
  short_name: string;
  icon_slug: string;
  candidates_count: number;
  champion: BgCandidateRaw | null;
  runner_up: BgCandidateRaw | null;
  top3: BgCandidateRaw[];
  belt_status: string;
  streak_weeks: number;
  prev_champion_alias?: string;
}

export interface BattlegroupsDatasetRaw {
  generated_at: string | number;
  candidates_evaluated: number;
  total_battlegroups: number;
  title_tally: BgTitleTallyEntry[];
  belt_changes: BgBeltChangeEntry[];
  champions: BgChampionEntryRaw[];
}

export interface FilteredBgChampionEntry extends BgChampionEntryRaw {
  canonicalFaction: CanonicalFaction;
}

export interface FilteredBattlegroupsDataset {
  generatedAt: string | number;
  candidatesEvaluated: number;
  totalBattlegroups: number;
  titleTally: BgTitleTallyEntry[];
  beltChanges: BgBeltChangeEntry[];
  champions: FilteredBgChampionEntry[];
}

export interface DailyPlayerRaw {
  profile_id: number;
  steam_id?: string;
  alias: string;
  original_alias?: string;
  is_smurf?: boolean;
  smurf_of?: string;
  country?: string;
  games: number;
  wins: number;
  losses: number;
  win_rate: number;
  elo_delta: number;
  modes: string[];
  total_duration_sec: number;
  total_dmg: number;
  max_single_dmg?: number;
  total_vkills: number;
  total_sqkills: number;
  best_top_global_faced?: number | null;
  beat_top_global?: boolean;
  is_undefeated?: boolean;
  highlight?: string;
}

export interface DailyAwardMvp {
  alias: string;
  profile_id?: number;
  games: number;
  wins: number;
  losses: number;
  elo_delta: number;
}

export interface DailyAwardMarathoner {
  alias: string;
  profile_id?: number;
  games: number;
  wins: number;
  losses: number;
  duration_sec: number;
}

export interface DailyAwardDestroyer {
  alias: string;
  profile_id?: number;
  dmgdone: number;
  vkill: number;
  mode: string;
  map_name: string;
}

export interface DailyAwardHotDuo {
  aliases: string[];
  profile_ids?: number[];
  games: number;
  wins: number;
  losses: number;
}

export interface DailyAwardBrDerby {
  allies_vets?: string[];
  axis_vets?: string[];
  mode: string;
  map_name: string;
  match_id?: number;
}

export interface DailyAwardsRaw {
  mvp: DailyAwardMvp | null;
  marathoner: DailyAwardMarathoner | null;
  top_destroyer: DailyAwardDestroyer | null;
  hot_duo: DailyAwardHotDuo | null;
  br_derby: DailyAwardBrDerby | null;
}

export interface MotdPlayerRaw {
  profile_id?: number;
  canonical_pid?: number;
  steam_id?: string;
  alias: string;
  country?: string;
  team_id?: number;
  faction: string;
  faction_short?: string;
  side?: FactionSide;
  won?: boolean;
  old_elo?: number | null;
  new_elo?: number | null;
  elo_delta?: number | null;
  is_veterano?: boolean;
  is_smurf?: boolean;
  smurf_of?: string;
  dmgdone?: number;
  ekills?: number;
  edeaths?: number;
  sqkill?: number;
  sqlost?: number;
  vkill?: number;
  vlost?: number;
  pcap?: number;
  has_counters?: boolean;
  global_rank?: number | null;
  global_rank_band?: string;
  is_top_global?: boolean;
}

export interface MotdScoreBreakdown {
  top_global?: number;
  upset_lobby?: number;
  lobby?: number;
  upset?: number;
  drama?: number;
  duration?: number;
  closeness?: number;
  unified_top15?: number;
  mode_perf_br?: number;
  mode?: number;
  individual?: number;
  br_derby?: number;
}

export interface MatchOfTheDayRaw {
  match_id: number;
  mode: string;
  matchtype_id?: number;
  map_code?: string;
  map_name: string;
  start_ts?: number;
  completion_ts?: number;
  duration_sec: number;
  winner_side: FactionSide;
  allies_team: MotdPlayerRaw[];
  axis_team: MotdPlayerRaw[];
  vp_allies: number | null;
  vp_axis: number | null;
  vp_source?: string;
  cohdb_share_allies?: number | null;
  cohdb_share_axis?: number | null;
  has_replay_urls?: boolean;
  coh3stats_url?: string;
  cohdb_url?: string;
  cohdb_verified?: boolean;
  epicness_score: number;
  selection_tier?: number;
  score_breakdown?: MotdScoreBreakdown;
  badges?: string[];
}

export interface DailyRecapSummaryRaw {
  total_unique_matches: number;
  active_veteranos: number;
  total_appearances: number;
  total_wins: number;
  total_losses: number;
  overall_win_rate: number;
  total_combat_seconds: number;
  net_community_elo: number;
}

export interface DailyRecapDatasetRaw {
  generated_at: number | string;
  target_date_brt: string;
  summary: DailyRecapSummaryRaw;
  players: DailyPlayerRaw[];
  awards: DailyAwardsRaw;
  match_of_the_day: MatchOfTheDayRaw | null;
}

export interface FilteredDailyRecapDataset {
  generatedAt: number | string;
  targetDateBrt: string;
  summary: {
    totalUniqueMatches: number;
    activeVeteranos: number;
    totalAppearances: number;
    totalWins: number;
    totalLosses: number;
    overallWinRate: number;
    totalCombatSeconds: number;
    netCommunityElo: number;
  };
  hadExcludedAccounts: boolean;
  players: DailyPlayerRaw[];
  awards: DailyAwardsRaw;
  matchOfTheDay: MatchOfTheDayRaw | null;
}

export interface SteamQueueStatRaw {
  mode: GameMode;
  faction: string;
  elo: number;
  rank: number;
  regionrank?: number;
  wins: number;
  losses: number;
  streak: number;
  lastmatchdate: number;
}

export interface SteamPlayerRaw {
  profile_id: number;
  alias: string;
  current_alias?: string;
  original_alias?: string;
  steam_id?: string;
  smurf_of?: string;
  is_smurf?: boolean;
  country?: string;
  is_expat?: boolean;
  level?: number;
  xp?: number;
  max_elo: number;
  best_mode?: string;
  total_wins: number;
  total_losses: number;
  last_match_date: number;
  modes: Record<string, SteamQueueStatRaw>;
  inactive_modes?: Record<string, SteamQueueStatRaw>;
  is_custom?: boolean;
  is_br_roster?: boolean;
  coh3stats_url?: string;
}

export interface SteamPlayersDatasetRaw {
  updated_at: number;
  total_players?: number;
  players: SteamPlayerRaw[];
}

export interface FilteredSteamPlayersDataset {
  updatedAt: number;
  players: SteamPlayerRaw[];
  totalCount: number;
}

export interface AvatarsDatasetRaw {
  updated_at?: number;
  source?: string;
  total_avatars?: number;
  by_profile_id?: Record<string, string>;
  by_steam_id?: Record<string, string>;
}

export interface SanitizedAvatarsMap {
  updatedAt: number;
  byProfileId: Record<string, string>;
  bySteamId: Record<string, string>;
}

export type DataSourceMode = 'live' | 'snapshot' | 'mixed';

export interface PlayerCrossRefBundle {
  profileId: number;
  alias: string;
  currentAlias?: string;
  originalAlias?: string;
  steamId?: string;
  country: string;
  isExpat: boolean;
  isVeterano: boolean;
  unified: FilteredUnifiedEntry | null;
  steam: SteamPlayerRaw | null;
  battlegroupBelts: FilteredBgChampionEntry[];
  teams2v2: FilteredArrangedTeam[];
  dailyRecap: DailyPlayerRaw | null;
  dailyDateBrt: string;
}

export interface PortalDataBundle {
  unified: FilteredUnifiedDataset;
  teams: FilteredArrangedTeamsDataset;
  battlegroups: FilteredBattlegroupsDataset;
  daily: FilteredDailyRecapDataset;
  steam: FilteredSteamPlayersDataset;
  avatars: SanitizedAvatarsMap;
  mainProfileIds: Set<number>;
}
