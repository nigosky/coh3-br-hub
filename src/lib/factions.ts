export type CanonicalFaction = 'american' | 'british' | 'german' | 'dak';
export type FactionSide = 'allies' | 'axis';

export interface FactionInfo {
  key: CanonicalFaction;
  short: 'USF' | 'UKF' | 'WER' | 'DAK';
  label: string;
  bannerLabel: string;
  side: FactionSide;
  sideLabel: 'Aliados' | 'Eixo';
  accent: string;
  bg: string;
  text: string;
  flag: string;
}

export const FACTIONS_ORDER: readonly CanonicalFaction[] = [
  'american',
  'british',
  'german',
  'dak',
];

export const FACTIONS: Record<CanonicalFaction, FactionInfo> = {
  american: {
    key: 'american',
    short: 'USF',
    label: 'US Forces',
    bannerLabel: 'US FORCES',
    side: 'allies',
    sideLabel: 'Aliados',
    accent: '#3B82F6',
    bg: '#141D2C',
    text: '#93C5FD',
    flag: 'us',
  },
  british: {
    key: 'british',
    short: 'UKF',
    label: 'British Forces',
    bannerLabel: 'BRITISH FORCES',
    side: 'allies',
    sideLabel: 'Aliados',
    accent: '#10B981',
    bg: '#11211E',
    text: '#6EE7B7',
    flag: 'gb',
  },
  german: {
    key: 'german',
    short: 'WER',
    label: 'Wehrmacht',
    bannerLabel: 'WEHRMACHT',
    side: 'axis',
    sideLabel: 'Eixo',
    accent: '#EF4444',
    bg: '#271519',
    text: '#FCA5A5',
    flag: 'de',
  },
  dak: {
    key: 'dak',
    short: 'DAK',
    label: 'Afrika Korps',
    bannerLabel: 'DEUTSCHES AFRIKAKORPS',
    side: 'axis',
    sideLabel: 'Eixo',
    accent: '#F59E0B',
    bg: '#271E11',
    text: '#FDE047',
    flag: 'de',
  },
};

export function normalizeFaction(raw: string | null | undefined): CanonicalFaction | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  if (clean === 'american' || clean === 'usf' || clean === 'us_forces') return 'american';
  if (clean === 'british' || clean === 'ukf' || clean === 'british_africa') return 'british';
  if (clean === 'german' || clean === 'wer' || clean === 'wehrmacht') return 'german';
  if (clean === 'dak' || clean === 'afrika_corps' || clean === 'afrikakorps') return 'dak';
  return null;
}

export function getFactionInfo(raw: string | null | undefined): FactionInfo | null {
  const key = normalizeFaction(raw);
  return key ? FACTIONS[key] : null;
}
