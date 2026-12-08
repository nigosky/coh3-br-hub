import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  INCLUDE_SMURFS,
  buildPortalDataBundle,
  buildSmurfProfileIdSet,
  filterArrangedTeams2v2,
  filterBattlegroupChampions,
  filterDailyRecap,
  filterSteamPlayers,
  filterUnifiedRanking,
  isSmurfRecord,
} from '../filters';
import {
  buildCoh3StatsMatchUrl,
  buildCoh3StatsPlayerUrl,
  sanitizeBgSlug,
  sanitizeCountryCode,
  sanitizeExternalUrl,
  sanitizeSteamAvatarUrl,
} from '../sanitize';
import {
  calculateSkillPoints,
  estimateRank,
  roundHalfToEven,
} from '../skillPoints';
import type {
  ArrangedTeamsDatasetRaw,
  AvatarsDatasetRaw,
  BattlegroupsDatasetRaw,
  DailyRecapDatasetRaw,
  SteamPlayersDatasetRaw,
  UnifiedRankingDatasetRaw,
} from '../../types/data';

const DATA_DIR = resolve(process.cwd(), 'public/data');

function loadJson<T>(filename: string): T {
  return JSON.parse(readFileSync(resolve(DATA_DIR, filename), 'utf-8')) as T;
}

const rawUnified = loadJson<UnifiedRankingDatasetRaw>('ranking_unificado_br.json');
const rawTeams = loadJson<ArrangedTeamsDatasetRaw>('times_arranjados_2v2_br.json');
const rawBattlegroups = loadJson<BattlegroupsDatasetRaw>('campeoes_battlegroups_br.json');
const rawDaily = loadJson<DailyRecapDatasetRaw>('boletim_diario_br.json');
const rawSteam = loadJson<SteamPlayersDatasetRaw>('jogadores_br_steam.json');
const rawAvatars = loadJson<AvatarsDatasetRaw>('avatars_br.json');

describe('Política de contas principais (v1: smurfs ocultadas)', () => {
  it('mantém INCLUDE_SMURFS desativado por padrão e detecta todas as smurfs sem colisão de nick', () => {
    expect(INCLUDE_SMURFS).toBe(false);
    const smurfIds = buildSmurfProfileIdSet(rawUnified, rawSteam);
    expect(smurfIds.size).toBe(9);
    // Conta principal "arc" (1005730) NÃO pode ser confundida com sua smurf homônima (917917)
    expect(smurfIds.has(1005730)).toBe(false);
    expect(smurfIds.has(917917)).toBe(true);
    expect(
      isSmurfRecord(
        { profile_id: 1005730, alias: 'arc', is_smurf: false, smurf_of: '' },
        smurfIds,
      ),
    ).toBe(false);
  });

  it('filtra e renumera o Ranking Unificado sem nenhuma smurf', () => {
    const smurfIds = buildSmurfProfileIdSet(rawUnified, rawSteam);
    const filtered = filterUnifiedRanking(rawUnified, smurfIds);

    expect(filtered.activeCount).toBe(29);
    expect(filtered.inactiveCount).toBe(9);
    expect(filtered.totalCount).toBe(38);
    expect(filtered.antiCarryAdjustedCount).toBe(18);

    expect(filtered.active[0]?.alias).toBe('Chacineiro');
    expect(filtered.active[0]?.displayRank).toBe(1);
    expect(filtered.active[3]?.alias).toBe('SaNgar [BR]');
    expect(filtered.active[3]?.displayRank).toBe(4);
    expect(filtered.inactive[0]?.displayRank).toBe(30);
    expect(filtered.inactive[filtered.inactive.length - 1]?.displayRank).toBe(38);

    for (const row of filtered.all) {
      expect(row.is_smurf).not.toBe(true);
      expect(row.smurf_of || '').toBe('');
      expect(row.alias).not.toMatch(/Smurf:/i);
      expect(smurfIds.has(row.profile_id)).toBe(false);
    }
  });

  it('filtra Times 2v2, Modos/Steam, Boletim Diário e Battlegroups sem smurfs', () => {
    const smurfIds = buildSmurfProfileIdSet(rawUnified, rawSteam);

    const teams = filterArrangedTeams2v2(rawTeams, smurfIds);
    expect(teams.totalCount).toBe(31);
    expect(teams.veteranosCount).toBe(24);
    expect(teams.allVeteranosCount).toBe(17);
    expect(Math.round(teams.maxAvgElo)).toBe(1423);
    expect(teams.teams.map((t) => t.displayRank)).toEqual(
      Array.from({ length: 31 }, (_, i) => i + 1),
    );
    for (const t of teams.teams) {
      expect(t.has_smurf).not.toBe(true);
      for (const pl of t.players) {
        expect(smurfIds.has(pl.profile_id)).toBe(false);
        expect(pl.alias).not.toMatch(/Smurf:/i);
      }
    }

    const steam = filterSteamPlayers(rawSteam, smurfIds);
    expect(steam.totalCount).toBe(39);
    for (const p of steam.players) {
      expect(smurfIds.has(p.profile_id)).toBe(false);
      expect(p.alias).not.toMatch(/Smurf:/i);
    }

    const daily = filterDailyRecap(rawDaily, smurfIds);
    expect(daily.players).toHaveLength(14);
    expect(daily.hadExcludedAccounts).toBe(true);
    expect(daily.summary.totalWins).toBe(51);
    expect(daily.summary.totalLosses).toBe(41);
    expect(daily.summary.overallWinRate).toBe(55);
    expect(daily.summary.netCommunityElo).toBe(76);
    expect(daily.summary.totalUniqueMatches).toBe(67);
    expect(daily.summary.totalCombatSeconds).toBe(90067);

    const bg = filterBattlegroupChampions(rawBattlegroups, smurfIds);
    expect(bg.champions).toHaveLength(28);
    expect(bg.beltChanges).toHaveLength(4);
    for (const entry of bg.champions) {
      if (entry.champion) {
        expect(smurfIds.has(entry.champion.profile_id)).toBe(false);
        expect(entry.champion.alias).not.toMatch(/Smurf:/i);
      }
      if (entry.runner_up) {
        expect(smurfIds.has(entry.runner_up.profile_id)).toBe(false);
      }
    }
  });

  it('monta o bundle completo com avatares sanitizados e bloqueia smurfs em mainProfileIds', () => {
    const bundle = buildPortalDataBundle({
      unified: rawUnified,
      teams: rawTeams,
      battlegroups: rawBattlegroups,
      daily: rawDaily,
      steam: rawSteam,
      avatars: rawAvatars,
    });

    expect(Object.keys(bundle.avatars.byProfileId).length).toBeGreaterThanOrEqual(200);
    expect(bundle.mainProfileIds.has(79327)).toBe(true); // Chacineiro
    expect(bundle.mainProfileIds.has(1390350)).toBe(false); // TearsInTheRain (smurf)
    expect(bundle.mainProfileIds.has(1333418)).toBe(false); // Charles Bronson (smurf)
  });

  it('promove runner-up automaticamente caso campeão de Battlegroup seja smurf', () => {
    const smurfIds = new Set([999999]);
    const synthetic: BattlegroupsDatasetRaw = {
      generated_at: '2026-12-08T00:00:00Z',
      candidates_evaluated: 2,
      total_battlegroups: 1,
      title_tally: [{ profile_id: 999999, alias: 'Fake (Smurf: X)', is_veterano: true, titles: 1 }],
      belt_changes: [],
      champions: [
        {
          faction: 'american',
          faction_label: 'US FORCES',
          faction_short: 'USF',
          side: 'allies',
          bg_name: 'Armored Battlegroup',
          short_name: 'Armored',
          icon_slug: 'american_armored_battlegroup',
          candidates_count: 2,
          champion: {
            profile_id: 999999,
            alias: 'Fake (Smurf: X)',
            score: 700,
            eff_elo: 1700,
            fac_mode: '1v1',
            carry_mult: 1,
            wins: 10,
            losses: 0,
            selections: 10,
            win_rate: 100,
            l30_wins: 10,
            l30_losses: 0,
            apm: 100,
            upset_wins: 0,
            upset_opps: 0,
          },
          runner_up: {
            profile_id: 79327,
            alias: 'Chacineiro',
            is_veterano: true,
            score: 650,
            eff_elo: 1645,
            fac_mode: '2v2',
            carry_mult: 1,
            wins: 20,
            losses: 5,
            selections: 25,
            win_rate: 80,
            l30_wins: 20,
            l30_losses: 5,
            apm: 98,
            upset_wins: 2,
            upset_opps: 3,
          },
          top3: [],
          belt_status: 'defended',
          streak_weeks: 1,
        },
      ],
    };

    synthetic.champions[0].top3 = [
      synthetic.champions[0].champion!,
      synthetic.champions[0].runner_up!,
    ];

    const out = filterBattlegroupChampions(synthetic, smurfIds);
    expect(out.champions[0]?.champion?.profile_id).toBe(79327);
    expect(out.champions[0]?.runner_up).toBeNull();
    expect(out.titleTally[0]?.profile_id).toBe(79327);
  });
});

describe('Fórmula de Skill Points e estimativa de posição', () => {
  it('reproduz roundHalfToEven e cálculo exato de Skill Points com âncora + 15%', () => {
    expect(roundHalfToEven(2.5)).toBe(2);
    expect(roundHalfToEven(3.5)).toBe(4);

    // Exemplo Chacineiro (effective ELOs iguais aos max ELOs):
    const chac = calculateSkillPoints({
      '1v1': 1563,
      '2v2': 1646,
      '3v3': 1547,
      '4v4': 1542,
    });
    expect(chac.anchorMode).toBe('1v1');
    expect(chac.anchorScore).toBe(2126);
    expect(chac.totalRounded).toBe(2435);

    const empty = calculateSkillPoints({});
    expect(empty.validModesCount).toBe(0);
    expect(empty.totalRounded).toBe(0);
  });

  it('estima posição contra os veteranos ativos', () => {
    const smurfIds = buildSmurfProfileIdSet(rawUnified, rawSteam);
    const filtered = filterUnifiedRanking(rawUnified, smurfIds);

    const rankTop = estimateRank(2600, filtered.active);
    expect(rankTop.estimatedRank).toBe(1);
    expect(rankTop.above).toBeNull();

    const rankMid = estimateRank(2060, filtered.active);
    expect(rankMid.estimatedRank).toBe(5);
    expect(rankMid.above?.alias).toBe('SaNgar [BR]');
    expect(rankMid.below?.alias).toBe('Lem22');
  });
});

describe('Sanitização de URLs, avatares e slugs', () => {
  it('bloqueia esquemas perigosos e hosts não autorizados', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('http://coh3stats.com/players/79327')).toBeNull();
    expect(sanitizeExternalUrl('https://evil.example/players/79327')).toBeNull();
    expect(sanitizeExternalUrl('https://coh3stats.com/players/79327')).toBe(
      'https://coh3stats.com/players/79327',
    );
    expect(sanitizeExternalUrl('https://cohdb.com/matches/94162713')).toBe(
      'https://cohdb.com/matches/94162713',
    );
  });

  it('valida estritamente URLs de avatar Steam CDN, slugs e países', () => {
    expect(
      sanitizeSteamAvatarUrl(
        'https://avatars.fastly.steamstatic.com/f3e3499461c9308bf7c836e0d3577a09361d2ae4_medium.jpg',
      ),
    ).toBeTruthy();
    expect(
      sanitizeSteamAvatarUrl(
        'https://avatars.fastly.steamstatic.com/abc.jpg?foo=1',
      ),
    ).toBeNull();
    expect(sanitizeSteamAvatarUrl('https://evil.com/abc.jpg')).toBeNull();

    expect(sanitizeBgSlug('american_armored_battlegroup')).toBe(
      'american_armored_battlegroup',
    );
    expect(sanitizeBgSlug('../etc/passwd')).toBeNull();
    expect(sanitizeCountryCode('uk')).toBe('gb');
    expect(sanitizeCountryCode('invalid')).toBe('un');
    expect(buildCoh3StatsPlayerUrl(79327)).toBe('https://coh3stats.com/players/79327');
    expect(buildCoh3StatsPlayerUrl(-1)).toBeNull();
    expect(buildCoh3StatsMatchUrl(94162713)).toBe('https://coh3stats.com/matches/94162713');
  });
});
