import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import { GAME_MODES, MIN_GAMES_PER_QUEUE, type GameMode } from '../lib/constants';
import { formatDateBrt, formatDateTimeBrt } from '../lib/dates';
import {
  FACTIONS_ORDER,
  FACTIONS,
  normalizeFaction,
  type CanonicalFaction,
} from '../lib/factions';
import { usePageSeo } from '../lib/seo';
import type { SteamPlayerRaw, SteamQueueStatRaw } from '../types/data';
import {
  CountryFlag,
  EmptyState,
  FactionPill,
  PlayerAvatar,
  SortableTh,
  VeteranoBadge,
  type SortDirection,
} from '../components/ui/Primitives';

type ModeSelect = GameMode | 'best';
type FacSelect = 'all' | CanonicalFaction;
type QueueSortKey = 'elo' | 'rank' | 'regionrank' | 'alias' | 'streak' | 'wr' | 'total' | 'last';

interface QueueRow {
  player: SteamPlayerRaw;
  stat: SteamQueueStatRaw;
  canonicalFaction: CanonicalFaction;
  isInactiveQueue: boolean;
  totalGames: number;
  winRate: number;
  brPos: number;
}

function pickBestQueueForPlayer(
  player: SteamPlayerRaw,
  modeSel: ModeSelect,
  facSel: FacSelect,
  includeInactive: boolean,
  minGamesOnly: boolean,
): Omit<QueueRow, 'brPos'> | null {
  const candidates: Array<{
    stat: SteamQueueStatRaw;
    fac: CanonicalFaction;
    inactive: boolean;
  }> = [];

  const collect = (bucket: Record<string, SteamQueueStatRaw> | undefined, inactive: boolean) => {
    if (!bucket) return;
    for (const stat of Object.values(bucket)) {
      const fac = normalizeFaction(stat.faction);
      if (!fac) continue;
      if (modeSel !== 'best' && stat.mode !== modeSel) continue;
      if (facSel !== 'all' && fac !== facSel) continue;
      const games = (stat.wins || 0) + (stat.losses || 0);
      if (minGamesOnly && games < MIN_GAMES_PER_QUEUE) continue;
      if (!stat.elo || stat.elo <= 0) continue;
      candidates.push({ stat, fac, inactive });
    }
  };

  collect(player.modes, false);
  if (includeInactive) {
    collect(player.inactive_modes, true);
  }

  if (candidates.length === 0) return null;

  // Preferir fila ativa no empate; maior ELO sempre vence
  candidates.sort((a, b) => {
    if (b.stat.elo !== a.stat.elo) return b.stat.elo - a.stat.elo;
    if (a.inactive !== b.inactive) return a.inactive ? 1 : -1;
    const ga = (a.stat.wins || 0) + (a.stat.losses || 0);
    const gb = (b.stat.wins || 0) + (b.stat.losses || 0);
    return gb - ga;
  });

  const best = candidates[0];
  const totalGames = (best.stat.wins || 0) + (best.stat.losses || 0);
  const winRate =
    totalGames > 0 ? Math.round(((best.stat.wins || 0) * 100) / totalGames) : 0;

  return {
    player,
    stat: best.stat,
    canonicalFaction: best.fac,
    isInactiveQueue: best.inactive,
    totalGames,
    winRate,
  };
}

export function ModesFactionsPage() {
  const { data, getAvatarUrl } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const [params, setParams] = useSearchParams();

  usePageSeo(
    'Modos & Facções (16 Filas)',
    'Consulte todas as 16 filas oficiais (1v1, 2v2, 3v3, 4v4 × USF, UKF, Wehrmacht, DAK) dos Veteranos CoH3 Brasil.',
  );

  const query = params.get('q') ?? '';
  const modeParam = params.get('mode') ?? '1v1';
  const modeSel: ModeSelect =
    modeParam === 'best' || (GAME_MODES as readonly string[]).includes(modeParam)
      ? (modeParam as ModeSelect)
      : '1v1';
  const facParam = params.get('fac') ?? 'all';
  const facSel: FacSelect = (FACTIONS_ORDER as readonly string[]).includes(facParam)
    ? (facParam as CanonicalFaction)
    : 'all';
  const includeInactive = params.get('inactive') === '1';
  const minGamesOnly = params.get('min10') !== '0';
  const sortKey = (params.get('sort') ?? 'elo') as QueueSortKey;
  const sortDir: SortDirection =
    params.get('dir') === 'asc' || params.get('dir') === 'desc'
      ? (params.get('dir') as SortDirection)
      : sortKey === 'rank' || sortKey === 'regionrank' || sortKey === 'alias'
        ? 'asc'
        : 'desc';

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const handleSort = (key: QueueSortKey) => {
    const next = new URLSearchParams(params);
    if (sortKey === key) {
      next.set('dir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort', key);
      next.set(
        'dir',
        key === 'rank' || key === 'regionrank' || key === 'alias' ? 'asc' : 'desc',
      );
    }
    setParams(next, { replace: true });
  };

  const steam = data?.steam;

  const rows = useMemo<QueueRow[]>(() => {
    if (!steam) return [];
    const q = query.trim().toLowerCase();

    const base = steam.players
      .filter((p) => {
        if (!q) return true;
        return (
          p.alias.toLowerCase().includes(q) ||
          (p.current_alias ?? '').toLowerCase().includes(q) ||
          (p.original_alias ?? '').toLowerCase().includes(q)
        );
      })
      .map((p) =>
        pickBestQueueForPlayer(p, modeSel, facSel, includeInactive, minGamesOnly),
      )
      .filter((r): r is Omit<QueueRow, 'brPos'> => r !== null)
      .sort((a, b) => b.stat.elo - a.stat.elo)
      .map((r, idx) => ({ ...r, brPos: idx + 1 }));

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...base].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'elo':
          cmp = a.stat.elo - b.stat.elo;
          break;
        case 'rank': {
          const ra = a.stat.rank > 0 ? a.stat.rank : 999_999;
          const rb = b.stat.rank > 0 ? b.stat.rank : 999_999;
          cmp = ra - rb;
          break;
        }
        case 'regionrank': {
          const ra = a.stat.regionrank && a.stat.regionrank > 0 ? a.stat.regionrank : 999_999;
          const rb = b.stat.regionrank && b.stat.regionrank > 0 ? b.stat.regionrank : 999_999;
          cmp = ra - rb;
          break;
        }
        case 'alias':
          cmp = a.player.alias.localeCompare(b.player.alias, 'pt-BR', { sensitivity: 'base' });
          break;
        case 'streak':
          cmp = a.stat.streak - b.stat.streak;
          break;
        case 'wr':
          cmp = a.winRate - b.winRate;
          break;
        case 'total':
          cmp = a.totalGames - b.totalGames;
          break;
        case 'last':
          cmp = (a.stat.lastmatchdate || 0) - (b.stat.lastmatchdate || 0);
          break;
      }
      return cmp === 0 ? a.brPos - b.brPos : cmp * mult;
    });
  }, [steam, query, modeSel, facSel, includeInactive, minGamesOnly, sortKey, sortDir]);

  if (!steam) return null;

  const activeSelectionLabel = `${modeSel === 'best' ? 'MELHOR MODO' : modeSel.toUpperCase()} • ${
    facSel === 'all' ? 'TODAS AS FACÇÕES' : FACTIONS[facSel].label.toUpperCase()
  }`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            Variações por Modo & Facção
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            Todas as 16 filas oficiais da Relic ({steam.totalCount} contas principais monitoradas) — rank global, regional e melhor facção.
          </p>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Atualizado em{' '}
          <strong className="text-[#E5E7EB]">{formatDateTimeBrt(steam.updatedAt)}</strong>
        </div>
      </div>

      {/* Matriz de filtros */}
      <section className="coh-card space-y-3 rounded-xl p-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-bold uppercase text-[#94A3B8]">Modo:</span>
            {([...GAME_MODES, 'best'] as const).map((m) => (
              <button
                key={m}
                type="button"
                id={`mode-btn-${m}`}
                onClick={() => updateParam('mode', m === '1v1' ? null : m)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-bold uppercase transition ${
                  modeSel === m
                    ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                    : 'border-[#2C3240] bg-[#0F1115] text-[#CBD5E1] hover:text-white'
                }`}
              >
                {m === 'best' ? 'Melhor Modo' : m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-bold uppercase text-[#94A3B8]">Facção:</span>
            <button
              type="button"
              id="fac-btn-all"
              onClick={() => updateParam('fac', null)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-bold transition ${
                facSel === 'all'
                  ? 'border-[#F5B82E] bg-[#1E293B] text-white'
                  : 'border-[#2C3240] bg-[#0F1115] text-[#94A3B8] hover:text-white'
              }`}
            >
              Todas (maior ELO)
            </button>
            {FACTIONS_ORDER.map((fk) => {
              const info = FACTIONS[fk];
              const active = facSel === fk;
              return (
                <button
                  key={fk}
                  type="button"
                  id={`fac-btn-${fk}`}
                  onClick={() => updateParam('fac', fk)}
                  className="cursor-pointer rounded-lg border px-2.5 py-1.5 font-bold transition"
                  style={
                    active
                      ? {
                          backgroundColor: info.bg,
                          borderColor: info.accent,
                          color: info.text,
                        }
                      : {
                          backgroundColor: '#0F1115',
                          borderColor: '#2C3240',
                          color: '#94A3B8',
                        }
                  }
                >
                  {info.short}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#22262E] pt-3">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="modes-search-input"
              type="text"
              value={query}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Buscar veterano..."
              aria-label="Filtrar por jogador"
              className="w-full rounded-lg border border-[#2C3240] bg-[#0F1115] py-1.5 pr-8 pl-8 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#F5B82E]"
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="toggle-modes-inactive"
              onClick={() => updateParam('inactive', includeInactive ? null : '1')}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 font-semibold transition ${
                includeInactive
                  ? 'border-[#AF4854] bg-[#28171D] text-[#FDA4AF]'
                  : 'border-[#2C3240] bg-[#0F1115] text-[#CBD5E1]'
              }`}
            >
              {includeInactive ? '✓ Incluindo filas inativas' : 'Incluir filas inativas'}
            </button>

            <button
              type="button"
              id="toggle-modes-min10"
              onClick={() => updateParam('min10', minGamesOnly ? '0' : null)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 font-semibold transition ${
                minGamesOnly
                  ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                  : 'border-[#2C3240] bg-[#0F1115] text-[#94A3B8]'
              }`}
            >
              {minGamesOnly ? '✓ Mín. 10 jogos' : 'Qualquer nº de jogos'}
            </button>
          </div>
        </div>
      </section>

      {rows.length === 0 ? (
        <EmptyState
          title="Nenhuma fila encontrada"
          description="Tente incluir filas inativas ou desativar o corte mínimo de 10 jogos."
          action={
            <button
              type="button"
              onClick={() => updateParam('inactive', '1')}
              className="cursor-pointer rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15]"
            >
              Incluir filas inativas
            </button>
          }
        />
      ) : (
        <>
          <div className="coh-panel hidden overflow-hidden rounded-xl md:block">
            <div className="coh-banner flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <VeteranoBadge size={20} />
                <span className="coh-display text-sm font-extrabold text-[#F5B82E] uppercase">
                  {activeSelectionLabel}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#BEB8AC]">
                {rows.length} contas ranqueadas
              </span>
            </div>

            <div className="coh-scroll overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                <thead>
                  <tr className="coh-gold-rule bg-[#161411]">
                    <th className="coh-display w-14 px-2 py-2.5 text-center text-[13px] font-bold uppercase text-[#F5B82E]">POS.</th>
                    <SortableTh label="ELO" sortKey="elo" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-20" />
                    <SortableTh label="GLOBAL" sortKey="rank" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-20" />
                    <SortableTh label="REGIÃO" sortKey="regionrank" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-20" />
                    <SortableTh label="JOGADOR" sortKey="alias" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                    <th className="coh-display px-2 py-2.5 text-center text-[13px] font-bold uppercase text-[#F5B82E]">FILA</th>
                    <SortableTh label="SEQ." sortKey="streak" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <th className="coh-display px-2 py-2.5 text-right text-[13px] font-bold uppercase text-[#F5B82E]">V-D</th>
                    <SortableTh label="WR%" sortKey="wr" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="JOGOS" sortKey="total" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="ÚLT. JOGO" sortKey="last" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-28 pr-3" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, idx) => {
                    const cls = r.isInactiveQueue
                      ? idx % 2 === 0
                        ? 'coh-inact-even'
                        : 'coh-inact-odd'
                      : idx % 2 === 0
                        ? 'coh-row-even'
                        : 'coh-row-odd';
                    return (
                      <tr
                        key={`${r.player.profile_id}-${r.stat.mode}-${r.canonicalFaction}`}
                        onClick={() => openPlayerDrawer(r.player.profile_id)}
                        className={`${cls} cursor-pointer transition-colors`}
                      >
                        <td className="coh-display px-2 py-2.5 text-center text-base font-extrabold text-[#E5E7EB]">
                          {r.brPos}
                        </td>
                        <td className="coh-display px-2 py-2.5 text-center text-[17px] font-extrabold text-[#FACC15]">
                          {Math.round(r.stat.elo)}
                        </td>
                        <td className="coh-display px-2 py-2.5 text-center text-sm font-bold text-[#CBD5E1]">
                          {r.stat.rank > 0 ? `#${r.stat.rank}` : '—'}
                        </td>
                        <td className="coh-display px-2 py-2.5 text-center text-sm font-semibold text-[#94A3B8]">
                          {r.stat.regionrank && r.stat.regionrank > 0 ? `#${r.stat.regionrank}` : '—'}
                        </td>
                        <td className="px-2 py-2.5">
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              alias={r.player.alias}
                              avatarUrl={getAvatarUrl(r.player.profile_id, r.player.steam_id)}
                              isInactive={r.isInactiveQueue}
                              size="xs"
                            />
                            <CountryFlag
                              code={r.player.country}
                              isExpat={Boolean(r.player.is_expat)}
                            />
                            <span className="text-sm font-bold text-white">
                              {r.player.alias}
                            </span>
                            {r.isInactiveQueue && (
                              <span className="rounded border border-[#AF4854] bg-[#28171D] px-1.5 py-0.5 text-[10px] font-semibold text-[#FDA4AF]">
                                Inativa
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <span className="rounded border border-[#2C3240] bg-[#0F1115] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#CBD5E1]">
                              {r.stat.mode}
                            </span>
                            <FactionPill faction={r.canonicalFaction} />
                          </div>
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-bold ${
                            r.stat.streak > 0
                              ? 'text-[#4ADE80]'
                              : r.stat.streak < 0
                                ? 'text-[#F87171]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {r.stat.streak > 0 ? `+${r.stat.streak}` : r.stat.streak}
                        </td>
                        <td className="px-2 py-2.5 text-right text-[#CBD5E1]">
                          {r.stat.wins}V–{r.stat.losses}D
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-bold ${
                            r.winRate >= 60 ? 'text-[#4ADE80]' : 'text-white'
                          }`}
                        >
                          {r.winRate}%
                        </td>
                        <td className="coh-display px-2 py-2.5 text-right text-sm font-bold text-[#CBD5E1]">
                          {r.totalGames}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#94A3B8]">
                          {formatDateBrt(r.stat.lastmatchdate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2 md:hidden">
            {rows.map((r) => (
              <button
                key={`${r.player.profile_id}-${r.stat.mode}-${r.canonicalFaction}`}
                type="button"
                onClick={() => openPlayerDrawer(r.player.profile_id)}
                className={`w-full cursor-pointer rounded-xl p-3 text-left ${
                  r.isInactiveQueue
                    ? 'border border-[#462831] border-l-4 border-l-[#AF4854] bg-[#28171D]'
                    : 'coh-card'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="coh-display w-6 text-center text-sm font-extrabold text-[#94A3B8]">
                      #{r.brPos}
                    </span>
                    <PlayerAvatar
                      alias={r.player.alias}
                      avatarUrl={getAvatarUrl(r.player.profile_id, r.player.steam_id)}
                      isInactive={r.isInactiveQueue}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {r.player.alias}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <span className="uppercase">{r.stat.mode}</span>
                        <FactionPill faction={r.canonicalFaction} />
                        {r.stat.rank > 0 && <span>Global #{r.stat.rank}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="coh-display text-xl font-extrabold leading-none text-[#FACC15]">
                      {Math.round(r.stat.elo)}
                    </div>
                    <div className="text-[10px] text-[#94A3B8]">ELO</div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] text-[#94A3B8]">
                  <span>
                    {r.stat.wins}V–{r.stat.losses}D ({r.winRate}%) • {r.totalGames} jogos
                  </span>
                  <span>{formatDateBrt(r.stat.lastmatchdate)}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ModesFactionsPage;
