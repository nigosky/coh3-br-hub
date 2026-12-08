import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Search, X } from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import { formatDateBrt, formatDateTimeBrt } from '../lib/dates';
import { buildCoh3StatsPlayerUrl } from '../lib/sanitize';
import { usePageSeo } from '../lib/seo';
import type { FilteredArrangedTeam, TeamPlayerRaw } from '../types/data';
import {
  CountryFlag,
  EmptyState,
  KpiCard,
  PlayerAvatar,
  SidePill,
  SortableTh,
  VeteranoBadge,
  type SortDirection,
} from '../components/ui/Primitives';

type TeamSortKey = 'rank' | 'elo' | 'wins' | 'losses' | 'ratio' | 'total' | 'streak' | 'last';
type VetFilter = 'all' | 'has_vet' | 'all_vet';
type SideFilter = 'all' | 'both' | 'axis' | 'allies';

export function Teams2v2Page() {
  const { data, getAvatarUrl, isMainProfile } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const [params, setParams] = useSearchParams();

  usePageSeo(
    'Times Arranjados 2v2',
    'Ranking de Times Arranjados 2v2 Brasileiros de Company of Heroes 3 — média ELO Eixo e Aliados, somente duplas ativas nos últimos 30 dias.',
  );

  const query = params.get('q') ?? '';
  const vetParam = params.get('vet') ?? 'all';
  const vetFilter: VetFilter =
    vetParam === 'has_vet' || vetParam === 'all_vet' ? vetParam : 'all';
  const sideParam = params.get('side') ?? 'all';
  const sideFilter: SideFilter =
    sideParam === 'both' || sideParam === 'axis' || sideParam === 'allies'
      ? sideParam
      : 'all';
  const sortKey = (params.get('sort') ?? 'rank') as TeamSortKey;
  const sortDir: SortDirection =
    params.get('dir') === 'asc' || params.get('dir') === 'desc'
      ? (params.get('dir') as SortDirection)
      : sortKey === 'rank'
        ? 'asc'
        : 'desc';

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const handleSort = (key: TeamSortKey) => {
    const next = new URLSearchParams(params);
    if (sortKey === key) {
      next.set('dir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort', key);
      next.set('dir', key === 'rank' ? 'asc' : 'desc');
    }
    setParams(next, { replace: true });
  };

  const dataset = data?.teams;

  const rows = useMemo(() => {
    if (!dataset) return [];
    const q = query.trim().toLowerCase();
    const filtered = dataset.teams.filter((t) => {
      if (vetFilter === 'has_vet' && !t.has_veterano) return false;
      if (vetFilter === 'all_vet' && !t.all_veteranos) return false;
      const hasAxis = t.sides.includes('axis') || t.axis_elo !== null;
      const hasAllies = t.sides.includes('allies') || t.allies_elo !== null;
      if (sideFilter === 'both' && !(hasAxis && hasAllies)) return false;
      if (sideFilter === 'axis' && !hasAxis) return false;
      if (sideFilter === 'allies' && !hasAllies) return false;
      if (q) {
        return t.players.some(
          (p) =>
            p.alias.toLowerCase().includes(q) ||
            (p.current_alias ?? '').toLowerCase().includes(q),
        );
      }
      return true;
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a: FilteredArrangedTeam, b: FilteredArrangedTeam) => {
      let cmp = 0;
      switch (sortKey) {
        case 'rank':
          cmp = a.displayRank - b.displayRank;
          break;
        case 'elo':
          cmp = a.avg_elo - b.avg_elo;
          break;
        case 'wins':
          cmp = a.wins - b.wins;
          break;
        case 'losses':
          cmp = a.losses - b.losses;
          break;
        case 'ratio':
          cmp = a.ratio - b.ratio;
          break;
        case 'total':
          cmp = a.total - b.total;
          break;
        case 'streak':
          cmp = a.streak - b.streak;
          break;
        case 'last':
          cmp = (a.last_match_date || 0) - (b.last_match_date || 0);
          break;
      }
      return cmp === 0 ? a.displayRank - b.displayRank : cmp * mult;
    });
  }, [dataset, query, vetFilter, sideFilter, sortKey, sortDir]);

  if (!dataset) return null;

  const renderPlayerLink = (p: TeamPlayerRaw) => {
    const canOpenDrawer = isMainProfile(p.profile_id);
    const extUrl = buildCoh3StatsPlayerUrl(p.profile_id);

    return (
      <div key={p.profile_id} className="flex min-w-0 items-center gap-2">
        <PlayerAvatar
          alias={p.alias}
          avatarUrl={getAvatarUrl(p.profile_id, p.steam_id)}
          isVeterano={Boolean(p.is_veterano)}
          size="xs"
        />
        <CountryFlag code={p.country} isExpat={Boolean(p.is_expat)} />
        {p.is_veterano && <VeteranoBadge size={14} />}
        {canOpenDrawer ? (
          <button
            type="button"
            onClick={() => openPlayerDrawer(p.profile_id)}
            className="cursor-pointer truncate text-left text-xs font-bold text-[#F3F4F6] transition hover:text-[#FACC15]"
          >
            {p.alias}
          </button>
        ) : extUrl ? (
          <a
            href={extUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-1 truncate text-xs font-semibold text-[#CBD5E1] transition hover:text-[#FACC15]"
            title="Abrir jogador no COH3 Stats"
          >
            <span className="truncate">{p.alias}</span>
            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" aria-hidden="true" />
          </a>
        ) : (
          <span className="truncate text-xs font-semibold text-[#CBD5E1]">{p.alias}</span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            Times Arranjados 2v2 BR
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            Duplas brasileiras ativas (≤{dataset.inactiveDaysCutoff} dias, mín.{' '}
            {dataset.minTotalGames} jogos) — média ELO Eixo + Aliados, contas principais.
          </p>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Atualizado em{' '}
          <strong className="text-[#E5E7EB]">{formatDateTimeBrt(dataset.updatedAt)}</strong>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <KpiCard
          label="Duplas Ativas"
          value={dataset.totalCount}
          sub={`≤${dataset.inactiveDaysCutoff} dias • mín. ${dataset.minTotalGames} jogos`}
          tone="gold"
        />
        <KpiCard
          label="Com Veterano"
          value={dataset.veteranosCount}
          sub="Destaque âmbar na tabela"
        />
        <KpiCard
          label="100% Veteranos"
          value={dataset.allVeteranosCount}
          sub="Ambos da casa"
        />
        <KpiCard
          label="Maior Média ELO"
          value={Math.round(dataset.maxAvgElo)}
          sub="Eixo + Aliados"
          tone="green"
        />
      </section>

      <section className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            id="teams-search-input"
            type="text"
            value={query}
            onChange={(e) => updateParam('q', e.target.value)}
            placeholder="Buscar jogador da dupla..."
            aria-label="Filtrar duplas por jogador"
            className="w-full rounded-lg border border-[#2C3240] bg-[#111318] py-2 pr-8 pl-8 text-xs text-white placeholder-[#64748B] outline-none focus:border-[#F5B82E]"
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

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex overflow-hidden rounded-lg border border-[#2C3240]">
            {(
              [
                ['all', 'Todas'],
                ['has_vet', 'Com Veterano'],
                ['all_vet', '100% Vet.'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => updateParam('vet', k === 'all' ? null : k)}
                className={`cursor-pointer px-2.5 py-2 font-semibold transition ${
                  vetFilter === k
                    ? 'bg-[#3A2D12] text-[#FACC15]'
                    : 'bg-[#111318] text-[#94A3B8] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="inline-flex overflow-hidden rounded-lg border border-[#2C3240]">
            {(
              [
                ['all', 'Todos lados'],
                ['both', 'Ambos'],
                ['axis', 'Eixo'],
                ['allies', 'Aliados'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => updateParam('side', k === 'all' ? null : k)}
                className={`cursor-pointer px-2.5 py-2 font-semibold transition ${
                  sideFilter === k
                    ? 'bg-[#1E293B] text-white'
                    : 'bg-[#111318] text-[#94A3B8] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {rows.length === 0 ? (
        <EmptyState
          title="Nenhuma dupla encontrada"
          description="Altere os filtros ou o nome pesquisado."
          action={
            <button
              type="button"
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
              className="cursor-pointer rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15]"
            >
              Limpar filtros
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
                  COH3 BRASIL • TIMES ARRANJADOS 2V2 (MÉDIA ELO)
                </span>
              </div>
              <span className="text-xs font-semibold text-[#BEB8AC]">
                Exibindo {rows.length} de {dataset.totalCount} duplas
              </span>
            </div>

            <div className="coh-scroll overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="coh-gold-rule bg-[#161411]">
                    <SortableTh label="POS." sortKey="rank" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-12" />
                    <SortableTh label="ELO" sortKey="elo" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-20" />
                    <th className="coh-display px-2 py-2.5 text-[13px] font-bold uppercase text-[#F5B82E]">
                      DUPLA (2V2)
                    </th>
                    <th className="coh-display px-2 py-2.5 text-center text-[13px] font-bold uppercase text-[#F5B82E]">
                      LADO
                    </th>
                    <SortableTh label="SEQ." sortKey="streak" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="VIT." sortKey="wins" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="DER." sortKey="losses" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="TAXA" sortKey="ratio" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="JOGOS" sortKey="total" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="ÚLT. JOGO" sortKey="last" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-28 pr-3" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((team, idx) => {
                    const rowCls = team.has_veterano
                      ? idx % 2 === 0
                        ? 'coh-vet-even'
                        : 'coh-vet-odd'
                      : idx % 2 === 0
                        ? 'coh-row-even'
                        : 'coh-row-odd';
                    return (
                      <tr key={team.pair_key} className={`${rowCls} transition-colors`}>
                        <td className="px-2 py-2.5 text-center">
                          <span
                            className={`coh-display text-base font-extrabold ${
                              team.displayRank === 1 ? 'text-[#FACC15]' : 'text-[#E5E7EB]'
                            }`}
                          >
                            {team.displayRank}
                          </span>
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <span
                            className={`coh-display text-[17px] font-extrabold ${
                              team.displayRank === 1 ? 'text-[#FACC15]' : 'text-white'
                            }`}
                          >
                            {Math.round(team.avg_elo)}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex flex-col gap-1">
                            {team.players.map((p) => renderPlayerLink(p))}
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                            {(team.axis_elo !== null || team.sides.includes('axis')) && (
                              <SidePill side="axis" elo={team.axis_elo} />
                            )}
                            {(team.allies_elo !== null || team.sides.includes('allies')) && (
                              <SidePill side="allies" elo={team.allies_elo} />
                            )}
                          </div>
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-extrabold ${
                            team.streak > 0
                              ? 'text-[#4ADE80]'
                              : team.streak < 0
                                ? 'text-[#F87171]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {team.streak > 0 ? `+${team.streak}` : team.streak}
                        </td>
                        <td className="coh-display px-2 py-2.5 text-right text-sm font-bold text-[#CBD5E1]">
                          {team.wins}
                        </td>
                        <td className="coh-display px-2 py-2.5 text-right text-sm font-semibold text-[#94A3B8]">
                          {team.losses}
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-extrabold ${
                            team.ratio >= 60 ? 'text-[#4ADE80]' : 'text-white'
                          }`}
                        >
                          {team.ratio}%
                        </td>
                        <td className="coh-display px-2 py-2.5 text-right text-sm font-bold text-[#CBD5E1]">
                          {team.total}
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs text-[#94A3B8]">
                          {formatDateBrt(team.last_match_date)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2.5 md:hidden">
            {rows.map((team) => (
              <div
                key={team.pair_key}
                className={`rounded-xl p-3 ${
                  team.has_veterano
                    ? 'border border-[#403623] border-l-4 border-l-[#F5B82E] bg-[#231D12]'
                    : 'border border-[#262B36] bg-[#14171E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`coh-display text-base font-extrabold ${
                          team.displayRank === 1 ? 'text-[#FACC15]' : 'text-[#94A3B8]'
                        }`}
                      >
                        #{team.displayRank}
                      </span>
                      {team.all_veteranos && (
                        <span className="rounded border border-[#DAA520]/60 bg-[#3A2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                          100% VET
                        </span>
                      )}
                    </div>
                    {team.players.map((p) => renderPlayerLink(p))}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="coh-display text-2xl font-extrabold leading-none text-[#FACC15]">
                      {Math.round(team.avg_elo)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#94A3B8]">ELO médio</div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {(team.axis_elo !== null || team.sides.includes('axis')) && (
                    <SidePill side="axis" elo={team.axis_elo} />
                  )}
                  {(team.allies_elo !== null || team.sides.includes('allies')) && (
                    <SidePill side="allies" elo={team.allies_elo} />
                  )}
                  <span
                    className={`coh-display ml-auto text-xs font-extrabold ${
                      team.streak > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                    }`}
                  >
                    Seq. {team.streak > 0 ? `+${team.streak}` : team.streak}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] text-[#CBD5E1]">
                  <span>
                    {team.wins}V–{team.losses}D ({team.ratio}%) • {team.total} jogos
                  </span>
                  <span className="text-[#94A3B8]">{formatDateBrt(team.last_match_date)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center gap-4 px-1 text-xs text-[#94A3B8]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[3px] border border-[#F5B82E] bg-[#231D12]" />
          Dupla com Veterano
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-2 border-[#22C55E] bg-[#132A1C]" />
          Comunidade BR (clique abre COH3 Stats)
        </span>
      </div>
    </div>
  );
}

export default Teams2v2Page;
