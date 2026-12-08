import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { getFactionInfo, type FactionSide } from '../../lib/factions';
import { sanitizeBgSlug, sanitizeCountryCode } from '../../lib/sanitize';

function getInitials(alias: string): string {
  const cleaned = alias.replace(/[^\p{L}\p{N} ]/gu, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function PlayerAvatar({
  alias,
  avatarUrl,
  isVeterano = true,
  isInactive = false,
  size = 'md',
}: {
  alias: string;
  avatarUrl?: string | null;
  isVeterano?: boolean;
  isInactive?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
    xl: 'h-14 w-14 text-base',
  }[size];

  const ringClass = isVeterano
    ? isInactive
      ? 'border-[#B0885C] bg-[#2D211A] text-[#E5C9A8]'
      : 'border-[#F5B82E] bg-[#2B2314] text-[#FDE68A]'
    : 'border-[#22C55E] bg-[#132A1C] text-[#BBF7D0]';

  const showImg = Boolean(avatarUrl) && !imgFailed;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 font-bold select-none ${dims} ${ringClass}`}
      aria-hidden="true"
    >
      {showImg ? (
        <img
          src={avatarUrl ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="coh-display leading-none">{getInitials(alias)}</span>
      )}
    </span>
  );
}

export function CountryFlag({
  code,
  isExpat = false,
  size = 'sm',
}: {
  code?: string | null;
  isExpat?: boolean;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);
  const safeCode = sanitizeCountryCode(code);
  const upper = safeCode.toUpperCase();
  const dims = size === 'md' ? 'h-4 w-6' : 'h-3.5 w-5';
  const showExpat = isExpat && safeCode !== 'br' && safeCode !== 'un';
  const title = showExpat
    ? `Brasileiro no exterior (${upper})`
    : safeCode === 'br'
      ? 'Brasil'
      : upper;

  return (
    <span className="inline-flex shrink-0 items-center gap-1" title={title}>
      {!failed ? (
        <img
          src={`/assets/flags/${safeCode}.png`}
          alt={title}
          loading="lazy"
          decoding="async"
          className={`${dims} rounded-[2px] border border-white/15 object-cover`}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="inline-flex items-center rounded border border-[#2C3240] bg-[#181B22] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#CBD5E1]">
          {upper}
        </span>
      )}
      {showExpat && (
        <span className="inline-flex items-center rounded border border-[#1E5635] bg-[#143020] px-1 py-0.5 text-[10px] font-bold leading-none text-[#86EFAC]">
          BR EXT
        </span>
      )}
    </span>
  );
}

export function VeteranoBadge({
  size = 16,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/assets/discord_veteranos_patente.png"
      alt="Veterano CoH3 Brasil"
      title="Veterano CoH3 Brasil"
      width={size}
      height={size}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}

export function BgIcon({
  slug,
  name,
  size = 'md',
}: {
  slug?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const safeSlug = sanitizeBgSlug(slug);
  const dims = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  }[size];

  if (!safeSlug || failed) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-md border border-[#302C24] bg-[#161411] text-[#F5B82E] ${dims}`}
      >
        <Shield className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={`/assets/battlegroups/${safeSlug}.png`}
      alt={`Ícone ${name}`}
      decoding="async"
      className={`${dims} shrink-0 rounded-md border border-white/10 bg-[#0F1115] object-contain p-0.5`}
      onError={() => setFailed(true)}
    />
  );
}

export function FactionPill({
  faction,
  showFullLabel = false,
}: {
  faction?: string | null;
  showFullLabel?: boolean;
}) {
  const info = getFactionInfo(faction);
  if (!info) {
    return (
      <span className="inline-flex items-center rounded border border-[#2C3240] bg-[#181B22] px-1.5 py-0.5 text-xs font-semibold text-[#94A3B8]">
        —
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-bold leading-tight"
      style={{
        backgroundColor: info.bg,
        border: `1px solid ${info.accent}99`,
        color: info.text,
      }}
      title={info.label}
    >
      {showFullLabel ? info.label : info.short}
    </span>
  );
}

export function SidePill({
  side,
  elo,
}: {
  side: FactionSide;
  elo?: number | null;
}) {
  const cls = side === 'axis' ? 'coh-pill-axis' : 'coh-pill-allies';
  const label = side === 'axis' ? 'EIXO' : 'ALIADOS';
  const hasElo = typeof elo === 'number' && Number.isFinite(elo) && elo > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight ${cls}`}
    >
      <span>{label}</span>
      {hasElo && <span className="coh-display text-xs">{Math.round(elo)}</span>}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  tone?: 'default' | 'gold' | 'green' | 'wine' | 'red';
}) {
  const valueColor = {
    default: 'text-[#F9FAFB]',
    gold: 'text-[#F5B82E]',
    green: 'text-[#4ADE80]',
    wine: 'text-[#FDA4AF]',
    red: 'text-[#F87171]',
  }[tone];

  return (
    <div className="coh-card rounded-lg px-3.5 py-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
        {label}
      </div>
      <div className={`coh-display mt-0.5 text-2xl font-extrabold leading-tight ${valueColor}`}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-[#94A3B8]">{sub}</div>}
    </div>
  );
}

export type SortDirection = 'asc' | 'desc';

export function SortableTh<K extends string>({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  align = 'left',
  className = '',
  title,
}: {
  label: string;
  sortKey: K;
  activeKey: K;
  direction: SortDirection;
  onSort: (key: K) => void;
  align?: 'left' | 'center' | 'right';
  className?: string;
  title?: string;
}) {
  const isActive = activeKey === sortKey;
  const alignCls =
    align === 'center'
      ? 'justify-center text-center'
      : align === 'right'
        ? 'justify-end text-right'
        : 'justify-start text-left';

  return (
    <th
      className={`py-2.5 px-2 select-none ${className}`}
      aria-sort={isActive ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
      title={title}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`coh-display inline-flex w-full cursor-pointer items-center gap-1 text-[13px] font-bold uppercase transition hover:text-[#FACC15] ${alignCls} ${
          isActive ? 'text-[#FACC15]' : 'text-[#F5B82E]'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3 w-3 shrink-0" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="coh-card rounded-xl px-6 py-12 text-center">
      <p className="coh-display text-lg font-bold uppercase text-[#E5E7EB]">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-sm text-[#94A3B8]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ message = 'Carregando rankings dos Veteranos...' }: { message?: string }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="coh-card h-24 animate-pulse rounded-xl bg-[#161922]" />
        ))}
      </div>
      <div className="coh-panel overflow-hidden rounded-xl">
        <div className="coh-banner px-4 py-3 text-xs font-semibold text-[#BEB8AC]">
          {message}
        </div>
        <div className="divide-y divide-[#22262E] p-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="my-2 h-9 animate-pulse rounded bg-[#181B22]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="coh-card mx-auto max-w-lg rounded-xl border-[#AF4854]/60 bg-[#241418] p-6 text-center">
      <AlertTriangle className="mx-auto h-8 w-8 text-[#F87171]" aria-hidden="true" />
      <h2 className="coh-display mt-3 text-xl font-bold uppercase text-white">
        Erro ao carregar os dados
      </h2>
      <p className="mt-1.5 text-sm text-[#FECACA]/85">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15] transition hover:bg-[#4B3A18]"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}
