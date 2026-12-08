import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Crown,
  Heart,
  Pin,
  Search,
  ShieldAlert,
  Star,
  X,
} from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import { usePrefs } from '../context/PrefsContext';
import { GAME_MODES, type GameMode } from '../lib/constants';
import { formatDateBrt, formatDateTimeBrt } from '../lib/dates';
import { getFactionInfo } from '../lib/factions';
import { usePageSeo } from '../lib/seo';
import type { FilteredUnifiedEntry } from '../types/data';
import {
  CountryFlag,
  EmptyState,
  KpiCard,
  PlayerAvatar,
  SortableTh,
  VeteranoBadge,
  type SortDirection,
} from '../components/ui/Primitives';

type SortKey =
  | 'rank'
  | 'skill'
  | 'alias'
  | '1v1'
  | '2v2'
  | '3v3'
  | '4v4'
  | 'ratio'
  | 'total'
  | 'last';

const VALID_SORTS = new Set<SortKey>([
  'rank',
  'skill',
  'alias',
  '1v1',
  '2v2',
  '3v3',
  '4v4',
  'ratio',
  'total',
  'last',
]);

function compareEntries(
  a: FilteredUnifiedEntry,
  b: FilteredUnifiedEntry,
  key: SortKey,
  dir: SortDirection,
  useRaw: boolean,
): number {
  const mult = dir === 'asc' ? 1 : -1;
  let cmp = 0;
  switch (key) {
    case 'rank':
      cmp = a.displayRank - b.displayRank;
      break;
    case 'skill': {
      const sa = useRaw ? a.raw_skill_points : a.skill_points;
      const sb = useRaw ? b.raw_skill_points : b.skill_points;
      cmp = sa - sb;
      break;
    }
    case 'alias':
      cmp = a.alias.localeCompare(b.alias, 'pt-BR', { sensitivity: 'base' });
      break;
    case '1v1':
    case '2v2':
    case '3v3':
    case '4v4': {
      const va = a.mode_max_elos?.[key] ?? -1;
      const vb = b.mode_max_elos?.[key] ?? -1;
      if (va === -1 && vb === -1) cmp = 0;
      else if (va === -1) return 1;
      else if (vb === -1) return -1;
      else cmp = va - vb;
      break;
    }
    case 'ratio':
      cmp = a.ratio - b.ratio;
      break;
    case 'total':
      cmp = a.total - b.total;
      break;
    case 'last':
      cmp = (a.last_match_date || 0) - (b.last_match_date || 0);
      break;
  }
  if (cmp === 0) return a.displayRank - b.displayRank;
  return cmp * mult;
}

export function UnifiedRankingPage() {
  const { data, getAvatarUrl } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const { pinnedProfileId, favoriteIds, isFavorite, toggleFavorite } = usePrefs();
  const [params, setParams] = useSearchParams();

  usePageSeo(
    'Ranking Unificado',
    'Ranking Unificado dos Veteranos de Company of Heroes 3 Brasil em Skill Points com Sistema Anti-Carry v4 (contas principais).',
  );

  // Nota: ?smurfs= é propositalmente ignorado na v1 (INCLUDE_SMURFS = false)
  const query = params.get('q') ?? '';
  const modeParam = params.get('mode') ?? 'all';
  const anchorFilter: 'all' | GameMode = (GAME_MODES as readonly string[]).includes(modeParam)
    ? (modeParam as GameMode)
    : 'all';
  const showRawSp = params.get('raw') === '1';
  const showInactive = params.get('inactive') !== '0';
  const onlyFavs = params.get('fav') === '1';
  const rawSort = (params.get('sort') ?? 'rank') as SortKey;
  const sortKey: SortKey = VALID_SORTS.has(rawSort) ? rawSort : 'rank';
  const defaultDir: SortDirection = sortKey === 'rank' || sortKey === 'alias' ? 'asc' : 'desc';
  const sortDir: SortDirection =
    params.get('dir') === 'asc' || params.get('dir') === 'desc'
      ? (params.get('dir') as SortDirection)
      : defaultDir;

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    next.delete('smurfs');
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const handleSort = (key: SortKey) => {
    const next = new URLSearchParams(params);
    next.delete('smurfs');
    if (sortKey === key) {
      next.set('dir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort', key);
      next.set('dir', key === 'rank' || key === 'alias' ? 'asc' : 'desc');
    }
    setParams(next, { replace: true });
  };

  const clearFilters = () => {
    setParams(new URLSearchParams(), { replace: true });
  };

  const unified = data?.unified;

  const top3 = useMemo(() => {
    if (!unified) return [];
    const base = [...unified.active];
    if (showRawSp) {
      base.sort((a, b) => b.raw_skill_points - a.raw_skill_points);
    }
    return base.slice(0, 3);
  }, [unified, showRawSp]);

  const pinnedEntry = useMemo(() => {
    if (!unified || pinnedProfileId === null) return null;
    return unified.all.find((e) => e.profile_id === pinnedProfileId) ?? null;
  }, [unified, pinnedProfileId]);

  const { activeRows, inactiveRows } = useMemo(() => {
    if (!unified) return { activeRows: [], inactiveRows: [] };
    const q = query.trim().toLowerCase();
    const matches = (p: FilteredUnifiedEntry) => {
      if (anchorFilter !== 'all' && p.anchor_mode !== anchorFilter) return false;
      if (onlyFavs && !favoriteIds.has(p.profile_id) && pinnedProfileId !== p.profile_id) {
        return false;
      }
      if (q) {
        const hit =
          p.alias.toLowerCase().includes(q) ||
          (p.current_alias ?? '').toLowerCase().includes(q) ||
          (p.original_alias ?? '').toLowerCase().includes(q) ||
          String(p.profile_id) === q;
        if (!hit) return false;
      }
      return true;
    };

    const act = unified.active
      .filter(matches)
      .sort((a, b) => compareEntries(a, b, sortKey, sortDir, showRawSp));
    const inact = showInactive
      ? unified.inactive
          .filter(matches)
          .sort((a, b) => compareEntries(a, b, sortKey, sortDir, showRawSp))
      : [];
    return { activeRows: act, inactiveRows: inact };
  }, [
    unified,
    query,
    anchorFilter,
    onlyFavs,
    favoriteIds,
    pinnedProfileId,
    sortKey,
    sortDir,
    showRawSp,
    showInactive,
  ]);

  if (!unified) return null;

  const hasActiveFilters =
    query.trim() !== '' || anchorFilter !== 'all' || onlyFavs || !showInactive;
  const totalShown = activeRows.length + inactiveRows.length;

  const renderDesktopRow = (entry: FilteredUnifiedEntry, idx: number) => {
    const isPinned = pinnedProfileId === entry.profile_id;
    const isFav = isFavorite(entry.profile_id);
    const sp = Math.round(showRawSp ? entry.raw_skill_points : entry.skill_points);
    const delta = Math.round(entry.carry_sp_delta);
    const showPenalty = !showRawSp && delta < 0;
    const isLeader = entry.displayRank === 1 && !entry.isInactive;
    const baseRowCls = entry.isInactive
      ? idx % 2 === 0
        ? 'coh-inact-even'
        : 'coh-inact-odd'
      : idx % 2 === 0
        ? 'coh-row-even'
        : 'coh-row-odd';

    return (
      <tr
        key={entry.profile_id}
        onClick={() => openPlayerDrawer(entry.profile_id)}
        className={`${baseRowCls} ${isPinned ? 'coh-row-pinned' : ''} cursor-pointer transition-colors`}
      >
        <td className="w-12 px-2 py-2.5 text-center">
          <span
            className={`coh-display text-base font-extrabold ${
              isLeader
                ? 'text-[#FACC15]'
                : entry.isInactive
                  ? 'text-[#D6DAE2]'
                  : 'text-[#E5E7EB]'
            }`}
          >
            {entry.displayRank}
          </span>
        </td>

        <td className="w-24 px-2 py-2.5 text-center">
          <div
            className={`coh-display text-[17px] font-extrabold leading-none ${
              isLeader
                ? 'text-[#FACC15]'
                : entry.isInactive
                  ? 'text-[#D6DAE2]'
                  : 'text-white'
            }`}
          >
            {sp}
          </div>
          {showPenalty && (
            <div
              className="mt-0.5 text-[11px] font-semibold leading-none text-[#F87171]"
              title={`Ajuste Anti-Carry v4: ${delta} SP (bruto ${Math.round(entry.raw_skill_points)}, mult ${entry.carry_mult.toFixed(2)}×)`}
            >
              {delta}
            </div>
          )}
        </td>

        <td className="px-2 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <PlayerAvatar
              alias={entry.alias}
              avatarUrl={getAvatarUrl(entry.profile_id, entry.steam_id)}
              isVeterano={Boolean(entry.is_custom ?? true)}
              isInactive={entry.isInactive}
              size="sm"
            />
            <CountryFlag code={entry.country} isExpat={Boolean(entry.is_expat)} />
            {entry.is_custom !== false && <VeteranoBadge size={16} />}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPlayerDrawer(entry.profile_id);
              }}
              className={`cursor-pointer truncate text-left text-sm font-bold transition hover:text-[#FACC15] ${
                entry.isInactive ? 'text-[#D6DAE2]' : 'text-[#F3F4F6]'
              }`}
            >
              {entry.alias}
            </button>
            {isPinned && (
              <span
                className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#DAA520]/60 bg-[#3A2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]"
                title="Seu perfil fixado"
              >
                <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                VOCÊ
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(entry.profile_id);
              }}
              aria-label={
                isFav ? `Remover ${entry.alias} dos favoritos` : `Favoritar ${entry.alias}`
              }
              title={isFav ? 'Remover dos favoritos' : 'Favoritar jogador'}
              className={`ml-auto shrink-0 cursor-pointer rounded p-1 transition ${
                isFav
                  ? 'text-[#FACC15]'
                  : 'text-[#4B5563] opacity-40 hover:text-[#F5B82E] hover:opacity-100'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-[#FACC15]' : ''}`} />
            </button>
          </div>
        </td>

        {GAME_MODES.map((m) => {
          const val = entry.mode_max_elos?.[m];
          if (!val) {
            return (
              <td key={m} className="w-16 px-1.5 py-2.5 text-center text-xs text-[#5E6674]">
                —
              </td>
            );
          }
          const fac = getFactionInfo(entry.mode_best_factions?.[m]);
          const eff = entry.mode_effective_elos?.[m];
          const tip = [
            `${m.toUpperCase()}: ${Math.round(val)} ELO`,
            fac ? `Melhor facção: ${fac.label}` : '',
            eff && Math.round(eff) !== Math.round(val)
              ? `Efetivo Anti-Carry: ${Math.round(eff)}`
              : '',
            entry.anchor_mode === m ? 'Modo âncora' : '',
          ]
            .filter(Boolean)
            .join(' • ');

          if (entry.anchor_mode === m) {
            return (
              <td key={m} className="w-16 px-1.5 py-2.5 text-center" title={tip}>
                <span
                  className={`coh-display inline-block min-w-[46px] rounded px-2 py-0.5 text-[14px] font-extrabold leading-tight ${
                    entry.isInactive ? 'coh-anchor-inact' : 'coh-anchor'
                  }`}
                >
                  {Math.round(val)}
                </span>
              </td>
            );
          }
          return (
            <td
              key={m}
              className={`coh-display w-16 px-1.5 py-2.5 text-center text-[14px] font-bold ${
                entry.isInactive ? 'text-[#B2B8C2]' : 'text-[#CED4DE]'
              }`}
              title={tip}
            >
              {Math.round(val)}
            </td>
          );
        })}

        <td
          className={`coh-display w-16 px-2 py-2.5 text-right text-[14px] font-bold ${
            entry.ratio >= 60
              ? 'text-[#4ADE80]'
              : entry.ratio >= 50
                ? 'text-[#E5E7EB]'
                : 'text-[#CBD5E1]'
          }`}
          title={`${entry.wins.toLocaleString('pt-BR')} vitórias / ${entry.losses.toLocaleString('pt-BR')} derrotas`}
        >
          {entry.ratio}%
        </td>

        <td
          className="coh-display w-20 px-2 py-2.5 text-right text-[14px] font-bold text-[#CBD5E1]"
          title={`${entry.wins.toLocaleString('pt-BR')}V – ${entry.losses.toLocaleString('pt-BR')}D (histórico PvP completo)`}
        >
          {entry.total.toLocaleString('pt-BR')}
        </td>

        <td className="w-28 px-3 py-2.5 text-right text-xs font-medium text-[#94A3B8]">
          {formatDateBrt(entry.last_match_date)}
        </td>
      </tr>
    );
  };

  const renderMobileCard = (entry: FilteredUnifiedEntry) => {
    const isPinned = pinnedProfileId === entry.profile_id;
    const sp = Math.round(showRawSp ? entry.raw_skill_points : entry.skill_points);
    const delta = Math.round(entry.carry_sp_delta);
    const showPenalty = !showRawSp && delta < 0;
    const isLeader = entry.displayRank === 1 && !entry.isInactive;

    return (
      <button
        key={entry.profile_id}
        type="button"
        onClick={() => openPlayerDrawer(entry.profile_id)}
        className={`w-full cursor-pointer rounded-xl p-3 text-left transition ${
          entry.isInactive
            ? 'border border-[#462831] border-l-4 border-l-[#AF4854] bg-[#28171D]'
            : isPinned
              ? 'border border-[#DAA520]/80 border-l-4 border-l-[#FACC15] bg-[#1C1810]'
              : 'border border-[#262B36] bg-[#14171E] active:bg-[#1B202A]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`coh-display w-7 shrink-0 text-center text-base font-extrabold ${
                isLeader ? 'text-[#FACC15]' : 'text-[#94A3B8]'
              }`}
            >
              #{entry.displayRank}
            </span>
            <PlayerAvatar
              alias={entry.alias}
              avatarUrl={getAvatarUrl(entry.profile_id, entry.steam_id)}
              isInactive={entry.isInactive}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold text-white">
                  {entry.alias}
                </span>
                {isPinned && (
                  <Pin className="h-3 w-3 shrink-0 text-[#FACC15]" aria-hidden="true" />
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <CountryFlag code={entry.country} isExpat={Boolean(entry.is_expat)} />
                <span>{entry.isInactive ? 'Inativo' : 'Veterano'}</span>
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div
              className={`coh-display text-xl font-extrabold leading-none ${
                isLeader ? 'text-[#FACC15]' : 'text-white'
              }`}
            >
              {sp}
            </div>
            <div
              className={`mt-0.5 text-[11px] font-semibold leading-none ${
                showPenalty ? 'text-[#F87171]' : 'text-[#94A3B8]'
              }`}
            >
              {showPenalty ? `${delta} AC` : 'SP'}
            </div>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
          {GAME_MODES.map((m) => {
            const val = entry.mode_max_elos?.[m];
            const isAnchor = entry.anchor_mode === m;
            return (
              <div
                key={m}
                className={`rounded-md py-1 text-xs ${
                  isAnchor
                    ? entry.isInactive
                      ? 'coh-anchor-inact font-bold'
                      : 'coh-anchor font-bold'
                    : 'bg-[#0F1115]/80 text-[#CBD5E1]'
                }`}
              >
                <span className="text-[10px] uppercase opacity-75">{m}</span>
                <div className="coh-display text-sm font-extrabold leading-tight">
                  {val ? Math.round(val) : '—'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] text-[#94A3B8]">
          <span>
            WR{' '}
            <strong className={entry.ratio >= 60 ? 'text-[#4ADE80]' : 'text-[#E5E7EB]'}>
              {entry.ratio}%
            </strong>{' '}
            • {entry.total.toLocaleString('pt-BR')} jogos
          </span>
          <span>{formatDateBrt(entry.last_match_date)}</span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Título da página (single h1) */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            Ranking Unificado dos Veteranos
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            Consolidação em Skill Points (1v1 a 4v4) com Sistema Anti-Carry v4 — contas principais.
          </p>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Atualizado em{' '}
          <strong className="text-[#E5E7EB]">{formatDateTimeBrt(unified.updatedAt)}</strong>
        </div>
      </div>

      {/* Atalho do perfil fixado ("Meu Perfil") */}
      {pinnedEntry && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DAA520]/50 bg-[#1B1710] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <PlayerAvatar
              alias={pinnedEntry.alias}
              avatarUrl={getAvatarUrl(pinnedEntry.profile_id, pinnedEntry.steam_id)}
              isInactive={pinnedEntry.isInactive}
              size="sm"
            />
            <div className="min-w-0 text-xs">
              <div className="flex items-center gap-1.5">
                <Pin className="h-3 w-3 text-[#FACC15]" aria-hidden="true" />
                <span className="font-semibold text-[#BEB8AC]">Meu Perfil:</span>
                <strong className="truncate text-white">{pinnedEntry.alias}</strong>
              </div>
              <p className="text-[#94A3B8]">
                <strong className="text-[#FACC15]">#{pinnedEntry.displayRank} BR</strong> •{' '}
                {Math.round(pinnedEntry.skill_points)} SP • Âncora{' '}
                <span className="uppercase">{pinnedEntry.anchor_mode}</span> • {pinnedEntry.ratio}% WR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPlayerDrawer(pinnedEntry.profile_id)}
            className="cursor-pointer rounded-lg border border-[#DAA520]/70 bg-[#3A2D12] px-3 py-1.5 text-xs font-bold text-[#FACC15] transition hover:bg-[#4B3A18]"
          >
            Abrir perfil
          </button>
        </div>
      )}

      {/* Pódio Top 3 (layout aprovado) */}
      {top3.length > 0 && (
        <section aria-label="Pódio Top 3 Veteranos" className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {top3.map((entry, idx) => {
            const isFirst = idx === 0;
            const rankNum = idx + 1;
            const sp = Math.round(showRawSp ? entry.raw_skill_points : entry.skill_points);
            const medalLabel =
              rankNum === 1 ? 'LÍDER BR' : rankNum === 2 ? 'VICE-LÍDER' : '3º LUGAR';
            return (
              <button
                key={entry.profile_id}
                type="button"
                id={`podium-card-${rankNum}`}
                onClick={() => openPlayerDrawer(entry.profile_id)}
                className={`group cursor-pointer rounded-xl p-4 text-left transition ${
                  isFirst
                    ? 'border border-[#F5B82E]/70 bg-[#1B1710] shadow-[0_8px_28px_rgba(245,184,46,0.08)] hover:border-[#FACC15]'
                    : 'coh-card hover:border-[#F5B82E]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                      isFirst
                        ? 'border border-[#DAA520]/70 bg-[#3A2D12] text-[#FACC15]'
                        : 'bg-[#1F2430] text-[#CBD5E1]'
                    }`}
                  >
                    {isFirst && <Crown className="h-3 w-3" aria-hidden="true" />}
                    #{rankNum} {medalLabel}
                  </span>
                  <span className="text-xs text-[#94A3B8]">
                    Âncora{' '}
                    <strong className="text-[#FACC15] uppercase">{entry.anchor_mode}</strong>
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      alias={entry.alias}
                      avatarUrl={getAvatarUrl(entry.profile_id, entry.steam_id)}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-base font-bold text-white transition group-hover:text-[#FACC15]">
                          {entry.alias}
                        </span>
                        <CountryFlag code={entry.country} isExpat={Boolean(entry.is_expat)} />
                      </div>
                      <div className="mt-0.5 text-xs text-[#94A3B8]">
                        <span className="font-semibold text-[#4ADE80]">{entry.ratio}% WR</span> •{' '}
                        {entry.total.toLocaleString('pt-BR')} jogos
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className={`coh-display text-3xl font-extrabold leading-none ${
                        isFirst ? 'text-[#FACC15]' : 'text-white'
                      }`}
                    >
                      {sp}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold uppercase text-[#94A3B8]">
                      {showRawSp ? 'SP Bruto' : 'Skill Pts'}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* KPIs rápidos */}
      <section aria-label="Resumo do ranking" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <KpiCard
          label="Veteranos Ativos"
          value={unified.activeCount}
          sub={`de ${unified.totalCount} contas principais`}
          tone="gold"
        />
        <KpiCard
          label="Inativos"
          value={unified.inactiveCount}
          sub="Sem fila ativa no momento"
          tone="wine"
        />
        <KpiCard
          label="Ajuste Anti-Carry"
          value={unified.antiCarryAdjustedCount}
          sub="Contas com delta < 0 SP"
          tone="default"
        />
        <KpiCard
          label="Corte por Fila"
          value={`${unified.minGamesPerQueue} jogos`}
          sub="Histórico PvP total em JOGOS"
          tone="green"
        />
      </section>

      {/* Barra de filtros e controles */}
      <section className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="unified-search-input"
              type="text"
              value={query}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Buscar veterano..."
              aria-label="Filtrar veteranos por nome"
              className="w-full rounded-lg border border-[#2C3240] bg-[#111318] py-2 pr-8 pl-8 text-xs text-white placeholder-[#64748B] outline-none transition focus:border-[#F5B82E]"
            />
            {query && (
              <button
                type="button"
                onClick={() => updateParam('q', null)}
                aria-label="Limpar busca"
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#94A3B8] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            id="toggle-raw-sp"
            onClick={() => updateParam('raw', showRawSp ? null : '1')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              showRawSp
                ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                : 'border-[#2C3240] bg-[#14171E] text-[#CBD5E1] hover:border-[#475569]'
            }`}
            title="Alternar entre Skill Points com Anti-Carry v4 (oficial) e pontuação bruta"
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {showRawSp ? 'Score: Bruto' : 'Score: Anti-Carry v4'}
          </button>

          <button
            type="button"
            id="toggle-inactive"
            onClick={() => updateParam('inactive', showInactive ? '0' : null)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              showInactive
                ? 'border-[#AF4854]/80 bg-[#28171D] text-[#FDA4AF]'
                : 'border-[#2C3240] bg-[#14171E] text-[#94A3B8] hover:border-[#475569]'
            }`}
          >
            {showInactive ? `Inativos (${unified.inactiveCount})` : 'Mostrar Inativos'}
          </button>

          {(favoriteIds.size > 0 || pinnedProfileId !== null || onlyFavs) && (
            <button
              type="button"
              id="toggle-favorites"
              onClick={() => updateParam('fav', onlyFavs ? null : '1')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                onlyFavs
                  ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                  : 'border-[#2C3240] bg-[#14171E] text-[#CBD5E1] hover:border-[#475569]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${onlyFavs ? 'fill-[#FACC15]' : ''}`} />
              Favoritos
            </button>
          )}
        </div>

        <div
          className="inline-flex overflow-hidden rounded-lg border border-[#2C3240] text-xs"
          role="group"
          aria-label="Filtrar por modo âncora"
        >
          {(['all', ...GAME_MODES] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateParam('mode', m === 'all' ? null : m)}
              className={`cursor-pointer px-2.5 py-2 font-bold uppercase transition ${
                anchorFilter === m
                  ? 'bg-[#3A2D12] text-[#FACC15]'
                  : 'bg-[#111318] text-[#94A3B8] hover:text-white'
              }`}
            >
              {m === 'all' ? 'Todos' : m}
            </button>
          ))}
        </div>
      </section>

      {/* Tabela Desktop / Cards Mobile */}
      {totalShown === 0 ? (
        <EmptyState
          title="Nenhum veterano encontrado"
          description="Ajuste o texto da busca ou limpe os filtros ativos."
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15]"
              >
                Limpar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="coh-panel hidden overflow-hidden rounded-xl md:block">
            <div className="coh-banner flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <VeteranoBadge size={20} />
                <span className="coh-display text-sm font-extrabold tracking-wide text-[#F5B82E] uppercase">
                  COH3 BRASIL • RANKING UNIFICADO ({showRawSp ? 'SP BRUTO' : 'SKILL POINTS'})
                </span>
              </div>
              <span className="text-xs font-semibold text-[#BEB8AC]">
                Exibindo {totalShown} de {unified.totalCount} veteranos
              </span>
            </div>

            <div className="coh-scroll overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="coh-gold-rule bg-[#161411]">
                    <SortableTh
                      label="POS."
                      sortKey="rank"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-12"
                    />
                    <SortableTh
                      label={showRawSp ? 'BRUTO' : 'SKILL'}
                      sortKey="skill"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-24"
                    />
                    <SortableTh
                      label="JOGADOR"
                      sortKey="alias"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                    <SortableTh
                      label="1V1"
                      sortKey="1v1"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-16"
                      title="Peso 2,0 sobre excedente acima de 1000"
                    />
                    <SortableTh
                      label="2V2"
                      sortKey="2v2"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-16"
                      title="Peso 1,5 sobre excedente acima de 1000"
                    />
                    <SortableTh
                      label="3V3"
                      sortKey="3v3"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-16"
                      title="Peso 1,0 sobre excedente acima de 1000"
                    />
                    <SortableTh
                      label="4V4"
                      sortKey="4v4"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="center"
                      className="w-16"
                      title="Peso 1,0 sobre excedente acima de 1000"
                    />
                    <SortableTh
                      label="TAXA"
                      sortKey="ratio"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="right"
                      className="w-16"
                    />
                    <SortableTh
                      label="JOGOS"
                      sortKey="total"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="right"
                      className="w-20"
                    />
                    <SortableTh
                      label="ÚLT. JOGO"
                      sortKey="last"
                      activeKey={sortKey}
                      direction={sortDir}
                      onSort={handleSort}
                      align="right"
                      className="w-28 pr-3"
                    />
                  </tr>
                </thead>
                <tbody>
                  {activeRows.map((entry, idx) => renderDesktopRow(entry, idx))}
                  {inactiveRows.length > 0 && (
                    <>
                      <tr className="border-t-2 border-[#AF4854] bg-[#361D25]">
                        <td
                          colSpan={10}
                          className="coh-display px-4 py-1.5 text-xs font-extrabold tracking-wider text-[#FDA4AF] uppercase"
                        >
                          Zona de Inativos ({inactiveRows.length}) — 100% sem fila ativa no momento
                        </td>
                      </tr>
                      {inactiveRows.map((entry, idx) => renderDesktopRow(entry, idx))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-2 md:hidden">
            {activeRows.map((entry) => renderMobileCard(entry))}
            {inactiveRows.length > 0 && (
              <>
                <div className="coh-display my-3 rounded-lg border-y border-[#AF4854] bg-[#301C23] px-3 py-1.5 text-xs font-extrabold tracking-wider text-[#FDA4AF] uppercase">
                  Zona de Inativos ({inactiveRows.length})
                </div>
                {inactiveRows.map((entry) => renderMobileCard(entry))}
              </>
            )}
          </div>
        </>
      )}

      {/* Legenda tática (sem itens de smurf na v1) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#94A3B8]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] border border-[#DAA520] bg-[#3A2D12]" />
            Modo âncora
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border-2 border-[#F5B82E] bg-[#2B2314]" />
            Veterano ativo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] border border-[#AF4854] bg-[#28171D]" />
            Inativo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-bold text-[#F87171]">−SP</span>
            Deflação Anti-Carry v4
          </span>
        </div>
        <span>Clique em qualquer veterano para abrir o perfil completo.</span>
      </div>
    </div>
  );
}

export default UnifiedRankingPage;
