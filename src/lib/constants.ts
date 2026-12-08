export const SITE_TITLE = 'CoH3 Brasil • Veteranos';
export const SITE_TAGLINE = 'Portal Público de Rankings • Anti-Carry v4';

export const DEFAULT_DATA_BASE_URL =
  'https://raw.githubusercontent.com/nigosky/coh3-br-ranking/main';

export const SOURCE_REPO_URL = 'https://github.com/nigosky/coh3-br-ranking';
export const TRACKER_REPO_URL = 'https://github.com/nigosky/coh3-br-tracker';
export const RADAR_REPO_URL = 'https://github.com/nigosky/coh3-br-lobby-radar';

export const DATA_FILES = {
  unified: 'ranking_unificado_br.json',
  teams: 'times_arranjados_2v2_br.json',
  battlegroups: 'campeoes_battlegroups_br.json',
  daily: 'boletim_diario_br.json',
  steam: 'jogadores_br_steam.json',
  avatars: 'avatars_br.json',
} as const;

export const ALLOWED_STEAM_AVATAR_HOSTS: ReadonlySet<string> = new Set([
  'avatars.steamstatic.com',
  'avatars.akamai.steamstatic.com',
  'avatars.cloudflare.steamstatic.com',
  'avatars.fastly.steamstatic.com',
  'steamcdn-a.akamaihd.net',
  'cdn.akamai.steamstatic.com',
]);

export const DEFAULT_ALLOWED_EXTERNAL_HOSTS: ReadonlySet<string> = new Set([
  'coh3stats.com',
  'www.coh3stats.com',
  'cohdb.com',
  'www.cohdb.com',
  'github.com',
]);

export const GAME_MODES = ['1v1', '2v2', '3v3', '4v4'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const MODE_WEIGHTS: Record<GameMode, number> = {
  '1v1': 2.0,
  '2v2': 1.5,
  '3v3': 1.0,
  '4v4': 1.0,
};

export const BASE_ELO = 1000;
export const SECONDARY_BONUS_RATE = 0.15;
export const MIN_GAMES_PER_QUEUE = 10;

export const UPDATE_SCHEDULE_BRT = [
  {
    id: 'unified',
    time: '00:02 BRT',
    frequency: 'Diário (backups 00:37 e 02:17 BRT)',
    title: 'Ranking Unificado & Times Arranjados 2v2',
    detail: 'Consulta oficial na Relic API + histórico incremental COH3 Stats Open Data.',
  },
  {
    id: 'daily',
    time: '08:03 BRT',
    frequency: 'Diário',
    title: 'Boletim Diário + Jogo do Dia',
    detail: 'Consolida todas as partidas dos veteranos no dia anterior (BRT) e destaca o replay principal.',
  },
  {
    id: 'battlegroups',
    time: '12:05 BRT',
    frequency: 'Semanal (Sábados)',
    title: 'Campeões BR por Battlegroup',
    detail: 'Recalcula os 28 cinturões Automatch (1v1 a 4v4) com Anti-Carry v4 e defesa semanal.',
  },
] as const;

export const STORAGE_KEYS = {
  swrCache: 'coh3br_swr_v1',
  prefs: 'coh3br_prefs_v1',
} as const;

export const SWR_TTL_MS = 1000 * 60 * 15; // 15 min fresh window
export const FETCH_TIMEOUT_MS = 10_000;
