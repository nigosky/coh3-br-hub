import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  Info,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import {
  formatCompactNumber,
  formatDateTimeBrt,
  formatDuration,
  formatIsoDatePtBr,
} from '../lib/dates';
import {
  buildCoh3StatsMatchUrl,
  sanitizeExternalUrl,
} from '../lib/sanitize';
import { usePageSeo } from '../lib/seo';
import type { DailyPlayerRaw, MotdPlayerRaw, MotdScoreBreakdown } from '../types/data';
import {
  CountryFlag,
  EmptyState,
  FactionPill,
  KpiCard,
  PlayerAvatar,
  SortableTh,
  VeteranoBadge,
  type SortDirection,
} from '../components/ui/Primitives';

type DailySortKey =
  | 'games'
  | 'alias'
  | 'wins'
  | 'win_rate'
  | 'elo_delta'
  | 'total_dmg'
  | 'total_vkills';

function formatDelta(val: number): string {
  const rounded = Math.round(val);
  return rounded > 0 ? `+${rounded}` : String(rounded);
}

function getEpicnessEntries(bd?: MotdScoreBreakdown) {
  if (!bd) return [];
  const items: Array<{ key: string; label: string; value: number; detail?: string }> = [
    {
      key: 'top_global',
      label: 'Top Global enfrentado',
      value: bd.top_global ?? 0,
    },
    {
      key: 'upset_lobby',
      label: 'Força do lobby & Upset',
      value: bd.upset_lobby ?? (bd.lobby ?? 0) + (bd.upset ?? 0),
      detail:
        typeof bd.lobby === 'number' || typeof bd.upset === 'number'
          ? `Lobby ${(bd.lobby ?? 0).toFixed(1)} · Upset ${(bd.upset ?? 0).toFixed(1)}`
          : undefined,
    },
    {
      key: 'drama',
      label: 'Drama & Duração',
      value: bd.drama ?? (bd.duration ?? 0) + (bd.closeness ?? 0),
      detail:
        typeof bd.duration === 'number' || typeof bd.closeness === 'number'
          ? `Duração ${(bd.duration ?? 0).toFixed(1)} · Equilíbrio ${(bd.closeness ?? 0).toFixed(1)}`
          : undefined,
    },
    {
      key: 'unified_top15',
      label: 'Peso no Ranking BR',
      value: bd.unified_top15 ?? 0,
    },
    {
      key: 'mode_perf_br',
      label: 'Desempenho individual',
      value: bd.mode_perf_br ?? (bd.mode ?? 0) + (bd.individual ?? 0),
    },
    {
      key: 'br_derby',
      label: 'Clássico BR',
      value: bd.br_derby ?? 0,
    },
  ];
  return items.filter((it) => it.value > 0 || it.key !== 'br_derby');
}

export function DailyRecapPage() {
  const { data, getAvatarUrl, isMainProfile } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const [sortKey, setSortKey] = useState<DailySortKey>('elo_delta');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  usePageSeo(
    'Boletim Diário',
    'Resumo diário das partidas dos Veteranos de Company of Heroes 3 Brasil, prêmios do dia e o card especial Jogo do Dia.',
  );

  const daily = data?.daily;

  const sortedPlayers = useMemo(() => {
    if (!daily) return [];
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...daily.players].sort((a: DailyPlayerRaw, b: DailyPlayerRaw) => {
      let cmp = 0;
      switch (sortKey) {
        case 'alias':
          cmp = a.alias.localeCompare(b.alias, 'pt-BR', { sensitivity: 'base' });
          break;
        case 'games':
          cmp = a.games - b.games;
          break;
        case 'wins':
          cmp = a.wins - b.wins;
          break;
        case 'win_rate':
          cmp = a.win_rate - b.win_rate;
          break;
        case 'elo_delta':
          cmp = a.elo_delta - b.elo_delta;
          break;
        case 'total_dmg':
          cmp = a.total_dmg - b.total_dmg;
          break;
        case 'total_vkills':
          cmp = a.total_vkills - b.total_vkills;
          break;
      }
      if (cmp === 0) return b.games - a.games || b.elo_delta - a.elo_delta;
      return cmp * mult;
    });
  }, [daily, sortKey, sortDir]);

  if (!daily) return null;

  const handleSort = (key: DailySortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'alias' ? 'asc' : 'desc');
    }
  };

  const { summary, awards, matchOfTheDay: motd } = daily;
  const coh3MatchUrl = motd
    ? sanitizeExternalUrl(motd.coh3stats_url) || buildCoh3StatsMatchUrl(motd.match_id)
    : null;
  const cohdbMatchUrl = motd ? sanitizeExternalUrl(motd.cohdb_url) : null;
  const epicBreakdown = motd ? getEpicnessEntries(motd.score_breakdown) : [];

  const renderMotdTeamSide = (
    title: string,
    side: 'allies' | 'axis',
    players: MotdPlayerRaw[],
    vp: number | null,
  ) => {
    if (!motd) return null;
    const isWinner = motd.winner_side === side;
    const boxCls =
      side === 'allies'
        ? 'border-[#4C92E8]/55 bg-[#122238]/90'
        : 'border-[#C44C54]/55 bg-[#2A1518]/90';
    const hdrColor = side === 'allies' ? 'text-[#93C5FD]' : 'text-[#FCA5A5]';

    return (
      <div className={`rounded-xl border p-3 ${boxCls}`}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`coh-display text-sm font-extrabold uppercase ${hdrColor}`}>
              {title}
            </span>
            {typeof vp === 'number' && (
              <span className="rounded bg-black/35 px-1.5 py-0.5 text-[11px] font-bold text-[#E5E7EB]">
                {vp} VP
              </span>
            )}
          </div>
          <span
            className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
              isWinner
                ? 'border border-[#1E5635] bg-[#143020] text-[#4ADE80]'
                : 'bg-black/30 text-[#94A3B8]'
            }`}
          >
            {isWinner ? 'Vitória' : 'Derrota'}
          </span>
        </div>

        <div className="space-y-1.5">
          {players.map((pl, idx) => {
            const pid = pl.profile_id ?? pl.canonical_pid ?? 0;
            const canOpen = pid > 0 && isMainProfile(pid);
            return (
              <div
                key={`${pid || pl.alias}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <FactionPill faction={pl.faction || pl.faction_short} />
                  <CountryFlag code={pl.country} />
                  {pl.is_veterano && <VeteranoBadge size={14} />}
                  {canOpen ? (
                    <button
                      type="button"
                      onClick={() => openPlayerDrawer(pid)}
                      className="cursor-pointer truncate text-left font-bold text-white hover:text-[#FACC15]"
                    >
                      {pl.alias}
                    </button>
                  ) : (
                    <span className="truncate font-semibold text-[#E5E7EB]">
                      {pl.alias}
                    </span>
                  )}
                  {pl.is_top_global && pl.global_rank && (
                    <span className="shrink-0 rounded border border-[#DAA520]/60 bg-[#3A2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                      #{pl.global_rank} Global
                    </span>
                  )}
                </div>
                <div className="shrink-0 text-right text-[11px] text-[#CBD5E1]">
                  {typeof pl.new_elo === 'number' && pl.new_elo > 0 && (
                    <span className="font-bold">{Math.round(pl.new_elo)}</span>
                  )}
                  {typeof pl.elo_delta === 'number' && pl.elo_delta !== 0 && (
                    <span
                      className={`ml-1 font-bold ${
                        pl.elo_delta > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                      }`}
                    >
                      ({formatDelta(pl.elo_delta)})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            Boletim Diário dos Veteranos
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            Resumo de <strong className="text-[#E5E7EB]">{formatIsoDatePtBr(daily.targetDateBrt)}</strong> (BRT) • publicado diariamente às 08:03 BRT.
          </p>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Gerado em{' '}
          <strong className="text-[#E5E7EB]">{formatDateTimeBrt(daily.generatedAt)}</strong>
        </div>
      </div>

      {/* KPIs do Dia */}
      <section aria-label="Indicadores do dia" className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <KpiCard
          label="Partidas Únicas"
          value={summary.totalUniqueMatches}
          sub="Jogos da comunidade no dia"
        />
        <KpiCard
          label="Veteranos Ativos"
          value={summary.activeVeteranos}
          sub="Contas principais em ação"
          tone="gold"
        />
        <KpiCard
          label="Placar do Dia"
          value={`${summary.totalWins}V–${summary.totalLosses}D`}
          sub={`${summary.overallWinRate}% taxa de vitória`}
          tone={summary.overallWinRate >= 50 ? 'green' : 'default'}
        />
        <KpiCard
          label="Saldo Líquido ELO"
          value={formatDelta(summary.netCommunityElo)}
          sub="Soma entre veteranos ativos"
          tone={summary.netCommunityElo >= 0 ? 'green' : 'red'}
        />
        <KpiCard
          label="Tempo em Combate"
          value={formatDuration(summary.totalCombatSeconds)}
          sub="Duração acumulada"
          tone="default"
        />
      </section>

      {daily.hadExcludedAccounts && (
        <div className="flex items-start gap-2 rounded-lg border border-[#262B36] bg-[#14171E] px-3 py-2 text-xs text-[#94A3B8]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5B82E]" aria-hidden="true" />
          <span>
            Totais individuais (placar e saldo de ELO) consideram exclusivamente as contas principais da comunidade nesta versão. Partidas únicas e tempo total preservam o consolidado do dia.
          </span>
        </div>
      )}

      {/* Prêmios do Dia */}
      {(awards.mvp || awards.marathoner || awards.top_destroyer || awards.hot_duo || awards.br_derby) && (
        <section aria-label="Prêmios do dia" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {awards.mvp && (
            <div className="rounded-xl border border-[#F5B82E]/50 bg-[#1B1710] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#F5B82E]">
                <span>MVP do Dia</span>
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-1 truncate text-base font-extrabold text-white">
                {awards.mvp.alias}
              </div>
              <div className="mt-0.5 text-xs text-[#CBD5E1]">
                <strong className="text-[#4ADE80]">{formatDelta(awards.mvp.elo_delta)} ELO</strong> •{' '}
                {awards.mvp.wins}V–{awards.mvp.losses}D ({awards.mvp.games} jogos)
              </div>
            </div>
          )}

          {awards.marathoner && (
            <div className="rounded-xl border border-[#60A5FA]/45 bg-[#121926] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#60A5FA]">
                <span>Maratonista</span>
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-1 truncate text-base font-extrabold text-white">
                {awards.marathoner.alias}
              </div>
              <div className="mt-0.5 text-xs text-[#CBD5E1]">
                <strong>{awards.marathoner.games} jogos</strong> •{' '}
                {formatDuration(awards.marathoner.duration_sec)}
              </div>
            </div>
          )}

          {awards.top_destroyer && (
            <div className="rounded-xl border border-[#F87171]/45 bg-[#241417] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#F87171]">
                <span>Máquina de Dano</span>
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-1 truncate text-base font-extrabold text-white">
                {awards.top_destroyer.alias}
              </div>
              <div className="mt-0.5 text-xs text-[#CBD5E1]">
                <strong>{formatCompactNumber(awards.top_destroyer.dmgdone)} dano</strong> •{' '}
                {awards.top_destroyer.vkill} blind. ({awards.top_destroyer.map_name})
              </div>
            </div>
          )}

          {awards.hot_duo && (
            <div className="rounded-xl border border-[#4ADE80]/45 bg-[#122219] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#4ADE80]">
                <span>Dupla Quente</span>
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-1 truncate text-base font-extrabold text-white">
                {awards.hot_duo.aliases.join(' + ')}
              </div>
              <div className="mt-0.5 text-xs text-[#CBD5E1]">
                <strong>
                  {awards.hot_duo.wins}V–{awards.hot_duo.losses}D
                </strong>{' '}
                juntos ({awards.hot_duo.games} jogos)
              </div>
            </div>
          )}

          {awards.br_derby && (
            <div className="rounded-xl border border-[#C084FC]/50 bg-[#1E1428] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#C084FC]">
                <span>Clássico BR</span>
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="mt-1 truncate text-base font-extrabold text-white">
                {(awards.br_derby.allies_vets?.[0] ?? 'Aliados')} vs{' '}
                {(awards.br_derby.axis_vets?.[0] ?? 'Eixo')}
              </div>
              <div className="mt-0.5 text-xs text-[#CBD5E1]">
                {awards.br_derby.mode.toUpperCase()} • {awards.br_derby.map_name}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Jogo do Dia */}
      {motd && (
        <section
          aria-label="Jogo do dia"
          className="overflow-hidden rounded-2xl border border-[#DAA520]/65 bg-[#151310] shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
        >
          <div className="coh-banner flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
              <span className="coh-display text-sm font-extrabold tracking-wide text-[#FACC15] uppercase sm:text-base">
                Jogo do Dia • {motd.map_name} ({motd.mode.toUpperCase()})
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#BEB8AC]">
              <span>Duração: {formatDuration(motd.duration_sec)}</span>
              <span className="rounded border border-[#DAA520]/60 bg-[#3A2D12] px-2 py-0.5 font-bold text-[#FACC15]">
                Epicidade {Math.round(motd.epicness_score)}
              </span>
            </div>
          </div>

          <div className="space-y-4 p-4">
            {motd.badges && motd.badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {motd.badges.map((badge) => {
                  const isTopGlobal = /TOP #/i.test(badge);
                  const isDerby = /CL[ÁA]SSICO/i.test(badge);
                  const badgeCls = isDerby
                    ? 'border-[#C084FC]/60 bg-[#1E1428] text-[#E9D5FF]'
                    : isTopGlobal
                      ? 'border-[#DAA520]/70 bg-[#3A2D12] text-[#FACC15]'
                      : 'border-[#2C3240] bg-[#181B22] text-[#CBD5E1]';
                  return (
                    <span
                      key={badge}
                      className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${badgeCls}`}
                    >
                      {badge}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {renderMotdTeamSide('Aliados', 'allies', motd.allies_team, motd.vp_allies)}
              {renderMotdTeamSide('Eixo', 'axis', motd.axis_team, motd.vp_axis)}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {coh3MatchUrl && (
                  <a
                    href={coh3MatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#302C24] bg-[#1D1B16] px-3 py-1.5 font-bold text-[#FACC15] transition hover:border-[#F5B82E]"
                  >
                    Ver no COH3 Stats
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {cohdbMatchUrl && (
                  <a
                    href={cohdbMatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3240] bg-[#181B22] px-3 py-1.5 font-semibold text-[#E5E7EB] transition hover:border-[#F5B82E]/60 hover:text-white"
                  >
                    Replay no cohdb
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {epicBreakdown.length > 0 && (
                <button
                  type="button"
                  id="btn-toggle-epicness"
                  onClick={() => setBreakdownOpen((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#2C3240] bg-[#14171E] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  <span>Critérios de Epicidade</span>
                  {breakdownOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>

            {breakdownOpen && epicBreakdown.length > 0 && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#262B36] bg-[#0F1115] p-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                {epicBreakdown.map((item) => (
                  <div key={item.key} className="rounded-lg bg-[#14171E] p-2">
                    <div className="text-[11px] text-[#94A3B8]">{item.label}</div>
                    <div className="coh-display mt-0.5 text-base font-extrabold text-[#FACC15]">
                      {item.value.toFixed(1)}
                    </div>
                    {item.detail && (
                      <div className="mt-0.5 text-[10px] text-[#64748B]">{item.detail}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tabela de Desempenho Diário */}
      {sortedPlayers.length === 0 ? (
        <EmptyState
          title="Sem atividade registrada neste boletim"
          description="Nenhuma partida contabilizada para as contas principais no período."
        />
      ) : (
        <>
          <div className="coh-panel hidden overflow-hidden rounded-xl md:block">
            <div className="coh-banner flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#F5B82E]" aria-hidden="true" />
                <span className="coh-display text-sm font-extrabold text-[#F5B82E] uppercase">
                  DESEMPENHO INDIVIDUAL DO DIA ({sortedPlayers.length})
                </span>
              </div>
              <span className="text-xs text-[#BEB8AC]">
                {formatIsoDatePtBr(daily.targetDateBrt)}
              </span>
            </div>

            <div className="coh-scroll overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="coh-gold-rule bg-[#161411]">
                    <SortableTh label="JOGADOR" sortKey="alias" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                    <SortableTh label="JOGOS" sortKey="games" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-16" />
                    <SortableTh label="V-D" sortKey="wins" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="center" className="w-20" />
                    <SortableTh label="WR%" sortKey="win_rate" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-16" />
                    <SortableTh label="Δ ELO" sortKey="elo_delta" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-20" />
                    <th className="coh-display px-2 py-2.5 text-center text-[13px] font-bold uppercase text-[#F5B82E]">MODOS</th>
                    <SortableTh label="DANO" sortKey="total_dmg" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-20" />
                    <SortableTh label="BLIND. / SQ" sortKey="total_vkills" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" className="w-24" />
                    <th className="coh-display px-3 py-2.5 text-right text-[13px] font-bold uppercase text-[#F5B82E]">DESTAQUE</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlayers.map((p, idx) => {
                    const canOpen = isMainProfile(p.profile_id);
                    return (
                      <tr
                        key={p.profile_id}
                        onClick={() => canOpen && openPlayerDrawer(p.profile_id)}
                        className={`${
                          idx % 2 === 0 ? 'coh-row-even' : 'coh-row-odd'
                        } ${canOpen ? 'cursor-pointer' : ''} transition-colors`}
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              alias={p.alias}
                              avatarUrl={getAvatarUrl(p.profile_id, p.steam_id)}
                              size="xs"
                            />
                            <CountryFlag code={p.country} />
                            <span className="text-sm font-bold text-white">{p.alias}</span>
                          </div>
                        </td>
                        <td className="coh-display px-2 py-2.5 text-center text-sm font-bold text-[#E5E7EB]">
                          {p.games}
                        </td>
                        <td className="px-2 py-2.5 text-center text-[#CBD5E1]">
                          {p.wins}V–{p.losses}D
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-bold ${
                            p.win_rate >= 60 ? 'text-[#4ADE80]' : 'text-white'
                          }`}
                        >
                          {p.win_rate}%
                        </td>
                        <td
                          className={`coh-display px-2 py-2.5 text-right text-sm font-extrabold ${
                            p.elo_delta > 0
                              ? 'text-[#4ADE80]'
                              : p.elo_delta < 0
                                ? 'text-[#F87171]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {formatDelta(p.elo_delta)}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <div className="inline-flex flex-wrap justify-center gap-1">
                            {p.modes.map((m) => (
                              <span
                                key={m}
                                className="rounded border border-[#2C3240] bg-[#0F1115] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#CBD5E1]"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="coh-display px-2 py-2.5 text-right text-sm font-bold text-[#CBD5E1]">
                          {formatCompactNumber(p.total_dmg)}
                        </td>
                        <td className="px-2 py-2.5 text-right text-[#CBD5E1]">
                          {p.total_vkills} / {p.total_sqkills}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {p.highlight ? (
                            <span className="inline-block rounded border border-[#DAA520]/60 bg-[#3A2D12] px-2 py-0.5 text-[10px] font-bold text-[#FACC15]">
                              {p.highlight}
                            </span>
                          ) : (
                            <span className="text-[#4B5563]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2 md:hidden">
            {sortedPlayers.map((p) => {
              const canOpen = isMainProfile(p.profile_id);
              return (
                <button
                  key={p.profile_id}
                  type="button"
                  onClick={() => canOpen && openPlayerDrawer(p.profile_id)}
                  className="coh-card w-full cursor-pointer rounded-xl p-3 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlayerAvatar
                        alias={p.alias}
                        avatarUrl={getAvatarUrl(p.profile_id, p.steam_id)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">{p.alias}</div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {p.wins}V–{p.losses}D ({p.win_rate}%) • {p.modes.join(' · ').toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`coh-display shrink-0 text-lg font-extrabold ${
                        p.elo_delta >= 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                      }`}
                    >
                      {formatDelta(p.elo_delta)} ELO
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-1.5 text-[11px] text-[#94A3B8]">
                    <span>
                      Dano {formatCompactNumber(p.total_dmg)} • {p.total_vkills} blind.
                    </span>
                    {p.highlight && (
                      <span className="rounded bg-[#3A2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                        {p.highlight}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default DailyRecapPage;
