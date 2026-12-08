import {
  ALLOWED_STEAM_AVATAR_HOSTS,
  DEFAULT_ALLOWED_EXTERNAL_HOSTS,
} from './constants';

const SAFE_BG_SLUG_RE = /^[a-z0-9_]{3,80}$/;
const SAFE_COUNTRY_CODE_RE = /^[a-z]{2}$/;
const SAFE_AVATAR_EXT_RE = /\.(?:jpg|jpeg|png|webp)$/i;
const SAFE_AVATAR_PATH_RE = /^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:jpg|jpeg|png|webp)$/i;

function hasForbiddenUrlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return /[\s\\]/.test(value);
}

export function sanitizeExternalUrl(
  raw: string | null | undefined,
  allowedHosts: ReadonlySet<string> | readonly string[] = DEFAULT_ALLOWED_EXTERNAL_HOSTS,
): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1024 || hasForbiddenUrlChars(trimmed)) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;

  const host = parsed.hostname.toLowerCase();
  const hostSet = allowedHosts instanceof Set ? allowedHosts : new Set(allowedHosts);
  if (!hostSet.has(host)) return null;

  return parsed.toString();
}

export function sanitizeSteamAvatarUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.length > 512 ||
    hasForbiddenUrlChars(trimmed) ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    trimmed.includes(';')
  ) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;
  if (parsed.search || parsed.hash) return null;

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_STEAM_AVATAR_HOSTS.has(host)) return null;
  if (!SAFE_AVATAR_PATH_RE.test(parsed.pathname) || !SAFE_AVATAR_EXT_RE.test(parsed.pathname)) {
    return null;
  }
  return trimmed;
}

export function sanitizeBgSlug(slug: string | null | undefined): string | null {
  if (typeof slug !== 'string') return null;
  const clean = slug.trim().toLowerCase();
  return SAFE_BG_SLUG_RE.test(clean) ? clean : null;
}

export function sanitizeCountryCode(code: string | null | undefined): string {
  if (typeof code !== 'string') return 'un';
  const clean = code.trim().toLowerCase();
  if (clean === 'uk') return 'gb';
  return SAFE_COUNTRY_CODE_RE.test(clean) ? clean : 'un';
}

export function isValidProfileId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
}

export function buildCoh3StatsPlayerUrl(profileId: number | null | undefined): string | null {
  if (!isValidProfileId(profileId)) return null;
  return `https://coh3stats.com/players/${profileId}`;
}

export function buildCoh3StatsMatchUrl(matchId: number | null | undefined): string | null {
  if (!isValidProfileId(matchId)) return null;
  return `https://coh3stats.com/matches/${matchId}`;
}

export function sanitizeDataBaseUrl(raw: string | undefined, fallback: string): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const clean = raw.trim().replace(/\/+$/, '');
  if (!clean) return fallback;
  if (clean.startsWith('/')) return clean;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
      return clean;
    }
  } catch {
    // ignore invalid override
  }
  return fallback;
}
