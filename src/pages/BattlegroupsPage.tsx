import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  ExternalLink,
  Flame,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import { formatDateTimeBrt } from '../lib/dates';
import {
  FACTIONS,
  FACTIONS_ORDER,
  type CanonicalFaction,
} from '../lib/factions';
import { buildCoh3StatsPlayerUrl } from '../lib/sanitize';
import { usePageSeo } from '../lib/seo';
import type { BgCandidateRaw, FilteredBgChampionEntry } from '../types/data';
import {
  BgIcon,
  CountryFlag,
  EmptyState,
  PlayerAvatar,
  VeteranoBadge,
} from '../components/ui/Primitives';

function BgTop3Modal({
  entry,
  onClose,
}: {
  entry: FilteredBgChampionEntry | null;
  onClose: () => void;
}) {
  const { getAvatarUrl, isMainProfile } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  if (!entry) return null;

  const fac = FACTIONS[entry.canonicalFaction];
  const podium: BgCandidateRaw[] =
    entry.top3 && entry.top3.length > 0
      ? entry.top3
      : [entry.champion, entry.runner_up].filter((x): x is BgCandidateRaw => Boolean(x));

  const openCand = (c: BgCandidateRaw) => {
    if (isMainProfile(c.profile_id)) {
      onClose();
      openPlayerDrawer(c.profile_id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bg-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="coh-panel coh-scroll animate-sheet-in max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border-[#302C24]">
        <div
          className="flex items-center justify-between gap-3 px-4 py-3"
          style={{
            backgroundColor: fac.bg,
            borderLeft: `5px solid ${fac.accent}`,
            borderBottom: '1px solid #302C24',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <BgIcon slug={entry.icon_slug} name={entry.short_name} size="lg" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase" style={{ color: fac.text }}>
                {fac.bannerLabel} • {entry.candidates_count} candidatos avaliados
              </div>
              <h2
                id="bg-modal-title"
                className="coh-display truncate text-xl font-extrabold text-white uppercase"
              >
                {entry.bg_name || entry.short_name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do Battlegroup"
            className="cursor-pointer rounded-md bg-black/30 p-1.5 text-[#CBD5E1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {podium.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#94A3B8]">
              Sem candidatos elegíveis para este Battlegroup.
            </p>
          ) : (
            podium.map((c, idx) => {
              const isChamp = idx === 0;
              const isMain = isMainProfile(c.profile_id);
              const coh3Url = buildCoh3StatsPlayerUrl(c.profile_id);
              return (
                <div
                  key={`${c.profile_id}-${idx}`}
                  className={`rounded-xl border p-3.5 ${
                    isChamp
                      ? 'border-[#DAA520]/70 bg-[#1B1710]'
                      : 'border-[#262B36] bg-[#14171E]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`coh-display w-7 text-center text-xl font-extrabold ${
                          isChamp ? 'text-[#FACC15]' : 'text-[#94A3B8]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <PlayerAvatar
                        alias={c.alias}
                        avatarUrl={getAvatarUrl(c.profile_id, c.steam_id)}
                        isVeterano={Boolean(c.is_veterano)}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isMain ? (
                            <button
                              type="button"
                              onClick={() => openCand(c)}
                              className="cursor-pointer text-sm font-bold text-white hover:text-[#FACC15]"
                            >
                              {c.alias}
                            </button>
                          ) : (
                            <span className="text-sm font-bold text-white">{c.alias}</span>
                          )}
                          <CountryFlag code={c.country} />
                          {c.is_veterano && <VeteranoBadge size={15} />}
                          {isChamp && (
                            <span className="rounded border border-[#DAA520]/70 bg-[#3A2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                              {entry.belt_status === 'new'
                                ? 'NOVO CINTURÃO'
                                : `DEFESA • ${entry.streak_weeks} SEM`}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[#94A3B8]">
                          {c.wins}V–{c.losses}D ({c.selections} escolhas) • ELO ef.{' '}
                          <strong className="text-[#E5E7EB]">{Math.round(c.eff_elo)}</strong> (
                          {c.fac_mode.toUpperCase()})
                          {coh3Url && !isMain && (
                            <a
                              href={coh3Url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 inline-flex items-center gap-0.5 text-[#F5B82E] hover:underline"
                            >
                              COH3 Stats <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="coh-display text-2xl font-extrabold text-[#FACC15]">
                        {c.score.toFixed(1)}
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">SCORE</div>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 md:grid-cols-6">
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">WR / Bayes</div>
                      <div className="font-bold text-[#4ADE80]">
                        {c.win_rate.toFixed(1)}%
                        {typeof c.bayes_win_rate === 'number'
                          ? ` (${c.bayes_win_rate.toFixed(0)}%)`
                          : ''}
                      </div>
                    </div>
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">Forma L30</div>
                      <div className="font-bold text-white">
                        {c.l30_wins}V-{c.l30_losses}D
                      </div>
                    </div>
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">APM / Dano</div>
                      <div className="font-bold text-white">
                        {Math.round(c.apm)} · {Math.round(c.dmg_pm ?? 0)}/m
                      </div>
                    </div>
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">K/D · Blind.</div>
                      <div className="font-bold text-white">
                        {(c.kd ?? 0).toFixed(2)} · {(c.veh_kd ?? 0).toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">Wipes · Mapa</div>
                      <div className="font-bold text-white">
                        {(c.net_wipes ?? 0) >= 0 ? '+' : ''}
                        {(c.net_wipes ?? 0).toFixed(1)} ·{' '}
                        {typeof c.pcap_ratio === 'number' && c.pcap_ratio > 0
                          ? `${c.pcap_ratio.toFixed(2)}×`
                          : '—'}
                      </div>
                    </div>
                    <div className="rounded bg-[#0F1115] p-2">
                      <div className="text-[10px] text-[#94A3B8]">Anti-Carry</div>
                      <div
                        className={`font-bold ${
                          c.carry_mult < 0.99 ? 'text-[#F87171]' : 'text-[#4ADE80]'
                        }`}
                      >
                        {c.carry_mult.toFixed(2)}× · {c.upset_wins}/{c.upset_opps}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function BattlegroupsPage() {
  const { data, getAvatarUrl, isMainProfile } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const [params, setParams] = useSearchParams();
  const [selectedBg, setSelectedBg] = useState<FilteredBgChampionEntry | null>(null);

  usePageSeo(
    'Campeões por Battlegroup',
    'Painel semanal dos 28 Battlegroups Automatch (1v1 a 4v4) de Company of Heroes 3 Brasil com cinturões, defesas e Top 3.',
  );

  const query = params.get('q') ?? '';
  const sideFilter = (params.get('side') ?? 'all') as 'all' | 'allies' | 'axis';
  const facFilter = (params.get('fac') ?? 'all') as 'all' | CanonicalFaction;
  const onlyChanges = params.get('changes') === '1';
  const onlyVets = params.get('vet') === '1';
  const viewMode = params.get('view') === 'cards' ? 'cards' : 'table';

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const dataset = data?.battlegroups;

  const grouped = useMemo(() => {
    if (!dataset) return [];
    const q = query.trim().toLowerCase();
    const list = dataset.champions.filter((bg) => {
      if (sideFilter !== 'all' && bg.side !== sideFilter) return false;
      if (facFilter !== 'all' && bg.canonicalFaction !== facFilter) return false;
      if (onlyChanges && bg.belt_status !== 'new') return false;
      if (onlyVets && !bg.champion?.is_veterano) return false;
      if (q) {
        const hit =
          bg.short_name.toLowerCase().includes(q) ||
          bg.bg_name.toLowerCase().includes(q) ||
          bg.faction_short.toLowerCase().includes(q) ||
          (bg.champion?.alias ?? '').toLowerCase().includes(q) ||
          (bg.runner_up?.alias ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return FACTIONS_ORDER.map((facKey) => ({
      facKey,
      info: FACTIONS[facKey],
      rows: list.filter((bg) => bg.canonicalFaction === facKey),
    })).filter((g) => g.rows.length > 0);
  }, [dataset, query, sideFilter, facFilter, onlyChanges, onlyVets]);

  if (!dataset) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            Campeões BR por Battlegroup
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            {dataset.totalBattlegroups} Battlegroups Automatch (1v1–4v4) •{' '}
            {dataset.candidatesEvaluated} candidatos avaliados • atualizado sábados 12:05 BRT.
          </p>
        </div>
        <div className="text-xs text-[#94A3B8]">
          Edição de{' '}
          <strong className="text-[#E5E7EB]">{formatDateTimeBrt(dataset.generatedAt)}</strong>
        </div>
      </div>

      {/* Quadro de Títulos */}
      {dataset.titleTally.length > 0 && (
        <section aria-label="Quadro de títulos" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {dataset.titleTally.map((item, idx) => {
            const canOpen = isMainProfile(item.profile_id);
            return (
              <div
                key={item.profile_id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                  idx === 0
                    ? 'border-[#F5B82E]/65 bg-[#1B1710]'
                    : 'coh-card'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerAvatar
                    alias={item.alias}
                    avatarUrl={getAvatarUrl(item.profile_id)}
                    isVeterano={item.is_veterano}
                    size="sm"
                  />
                  <div className="min-w-0">
                    {canOpen ? (
                      <button
                        type="button"
                        onClick={() => openPlayerDrawer(item.profile_id)}
                        className="cursor-pointer truncate text-left text-sm font-bold text-white hover:text-[#FACC15]"
                      >
                        {item.alias}
                      </button>
                    ) : (
                      <div className="truncate text-sm font-bold text-white">{item.alias}</div>
                    )}
                    <div className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                      {item.is_veterano && <VeteranoBadge size={12} />}
                      <span>{item.is_veterano ? 'Veterano' : item.category || 'Brasil'}</span>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={`coh-display text-2xl font-extrabold leading-none ${
                      idx === 0 ? 'text-[#FACC15]' : 'text-[#E5E7EB]'
                    }`}
                  >
                    {item.titles}
                  </div>
                  <div className="text-[10px] uppercase text-[#94A3B8]">
                    {item.titles === 1 ? 'título' : 'títulos'}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Todas as trocas de cinturão da semana */}
      {dataset.beltChanges.length > 0 && (
        <section className="rounded-xl border border-[#DAA520]/45 bg-[#1A1610] p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded border border-[#DAA520]/70 bg-[#3A2D12] px-2 py-0.5 text-[11px] font-bold text-[#FACC15] uppercase">
              <Flame className="h-3 w-3" aria-hidden="true" />
              {dataset.beltChanges.length} trocas de cinturão na semana
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {dataset.beltChanges.map((bc) => (
              <button
                key={`${bc.faction_short}-${bc.short_name}`}
                type="button"
                onClick={() => {
                  const found = dataset.champions.find(
                    (c) =>
                      c.faction_short === bc.faction_short &&
                      c.short_name === bc.short_name,
                  );
                  if (found) setSelectedBg(found);
                }}
                className="cursor-pointer rounded-lg border border-[#302C24] bg-[#14120E] px-3 py-2 text-left text-xs transition hover:border-[#F5B82E]/70"
              >
                <div className="font-bold text-[#F5B82E]">
                  {bc.faction_short} • {bc.short_name}
                </div>
                <div className="mt-0.5 text-[#E5E7EB]">
                  <strong>{bc.new_champion}</strong>{' '}
                  <span className="text-[#94A3B8]">tomou de {bc.prev_champion}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#BEB8AC]">
                  {bc.score.toFixed(1)} pts
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Controles */}
      <section className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="bg-search-input"
              type="text"
              value={query}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Buscar BG ou jogador..."
              aria-label="Filtrar Battlegroups"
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

          <div className="inline-flex overflow-hidden rounded-lg border border-[#2C3240]">
            {(
              [
                ['all', 'Todos'],
                ['allies', 'Aliados'],
                ['axis', 'Eixo'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => updateParam('side', k === 'all' ? null : k)}
                className={`cursor-pointer px-2.5 py-2 font-semibold ${
                  sideFilter === k
                    ? 'bg-[#1E293B] text-white'
                    : 'bg-[#111318] text-[#94A3B8] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap overflow-hidden rounded-lg border border-[#2C3240]">
            <button
              type="button"
              onClick={() => updateParam('fac', null)}
              className={`cursor-pointer px-2.5 py-2 font-semibold ${
                facFilter === 'all'
                  ? 'bg-[#3A2D12] text-[#FACC15]'
                  : 'bg-[#111318] text-[#94A3B8] hover:text-white'
              }`}
            >
              Todas
            </button>
            {FACTIONS_ORDER.map((fk) => (
              <button
                key={fk}
                type="button"
                onClick={() => updateParam('fac', fk)}
                className={`cursor-pointer px-2.5 py-2 font-bold ${
                  facFilter === fk
                    ? 'bg-[#3A2D12] text-[#FACC15]'
                    : 'bg-[#111318] text-[#94A3B8] hover:text-white'
                }`}
              >
                {FACTIONS[fk].short}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => updateParam('changes', onlyChanges ? null : '1')}
            className={`cursor-pointer rounded-lg border px-2.5 py-2 font-semibold ${
              onlyChanges
                ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                : 'border-[#2C3240] bg-[#14171E] text-[#CBD5E1]'
            }`}
          >
            Só trocas
          </button>

          <button
            type="button"
            onClick={() => updateParam('vet', onlyVets ? null : '1')}
            className={`cursor-pointer rounded-lg border px-2.5 py-2 font-semibold ${
              onlyVets
                ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
                : 'border-[#2C3240] bg-[#14171E] text-[#CBD5E1]'
            }`}
          >
            Só Veteranos
          </button>
        </div>

        <div className="hidden overflow-hidden rounded-lg border border-[#2C3240] md:inline-flex">
          <button
            type="button"
            id="btn-bg-view-table"
            onClick={() => updateParam('view', null)}
            className={`inline-flex cursor-pointer items-center gap-1 px-2.5 py-2 font-semibold ${
              viewMode === 'table'
                ? 'bg-[#3A2D12] text-[#FACC15]'
                : 'bg-[#111318] text-[#94A3B8] hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Tabela
          </button>
          <button
            type="button"
            id="btn-bg-view-cards"
            onClick={() => updateParam('view', 'cards')}
            className={`inline-flex cursor-pointer items-center gap-1 px-2.5 py-2 font-semibold ${
              viewMode === 'cards'
                ? 'bg-[#3A2D12] text-[#FACC15]'
                : 'bg-[#111318] text-[#94A3B8] hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
        </div>
      </section>

      {grouped.length === 0 ? (
        <EmptyState
          title="Nenhum Battlegroup encontrado"
          description="Limpe os filtros para ver todos os 28 Battlegroups."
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
        <div className="space-y-4">
          {grouped.map(({ facKey, info, rows }) => (
            <section
              key={facKey}
              className="coh-panel overflow-hidden rounded-xl"
            >
              <div
                className="flex items-center justify-between px-4 py-2"
                style={{
                  backgroundColor: info.bg,
                  borderLeft: `5px solid ${info.accent}`,
                  color: info.text,
                }}
              >
                <div className="flex items-center gap-2">
                  <CountryFlag code={info.flag} />
                  <span className="coh-display text-sm font-extrabold tracking-wider uppercase">
                    {info.bannerLabel} • {rows.length} BATTLEGROUP{rows.length > 1 ? 'S' : ''}
                  </span>
                </div>
                <span className="text-[11px] font-semibold uppercase opacity-80">
                  {info.sideLabel}
                </span>
              </div>

              {/* Desktop Table (when viewMode === 'table') */}
              {viewMode === 'table' && (
                <div className="coh-scroll hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[960px] border-collapse text-xs">
                    <thead>
                      <tr className="coh-gold-rule bg-[#161411] text-[#F5B82E]">
                        <th className="coh-display px-3 py-2 text-left text-[12px] font-bold uppercase">BATTLEGROUP</th>
                        <th className="coh-display px-2 py-2 text-left text-[12px] font-bold uppercase">#1 CAMPEÃO BR</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">SCORE</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">ELO/MODO</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">WR% • L30</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">APM</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">DANO/K:D</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">MAPA</th>
                        <th className="coh-display px-2 py-2 text-center text-[12px] font-bold uppercase">VS ELO+</th>
                        <th className="coh-display px-3 py-2 text-left text-[12px] font-bold uppercase">#2 VICE BR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((bg, idx) => {
                        const c = bg.champion;
                        const ru = bg.runner_up;
                        const isNew = bg.belt_status === 'new';
                        return (
                          <tr
                            key={bg.icon_slug}
                            onClick={() => setSelectedBg(bg)}
                            className={`${
                              idx % 2 === 0 ? 'coh-row-even' : 'coh-row-odd'
                            } cursor-pointer transition-colors`}
                          >
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-2.5">
                                <BgIcon slug={bg.icon_slug} name={bg.short_name} size="md" />
                                <div className="min-w-0">
                                  <div className="font-bold text-white">{bg.short_name}</div>
                                  <div className="text-[10px] text-[#94A3B8]">
                                    {bg.candidates_count} cand.
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-2 py-2">
                              {c ? (
                                <div className="flex items-center gap-2">
                                  <PlayerAvatar
                                    alias={c.alias}
                                    avatarUrl={getAvatarUrl(c.profile_id, c.steam_id)}
                                    isVeterano={Boolean(c.is_veterano)}
                                    size="xs"
                                  />
                                  {c.is_veterano && <VeteranoBadge size={14} />}
                                  <span className="font-bold text-[#F3F4F6]">{c.alias}</span>
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                      isNew
                                        ? 'border border-[#DAA520]/80 bg-[#3A2D12] text-[#FACC15]'
                                        : 'bg-[#1F2430] text-[#94A3B8]'
                                    }`}
                                  >
                                    {isNew ? 'NOVO' : `${bg.streak_weeks}s`}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[#64748B]">—</span>
                              )}
                            </td>
                            <td className="coh-display px-2 py-2 text-center text-sm font-extrabold text-[#FACC15]">
                              {c ? c.score.toFixed(1) : '—'}
                            </td>
                            <td className="px-2 py-2 text-center">
                              {c ? (
                                <>
                                  <div className="coh-display text-sm font-bold text-white">
                                    {Math.round(c.eff_elo)}
                                  </div>
                                  <div className="text-[10px] uppercase text-[#94A3B8]">
                                    {c.fac_mode}
                                  </div>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-2 py-2 text-center">
                              {c ? (
                                <>
                                  <div className="font-bold text-[#4ADE80]">
                                    {c.win_rate.toFixed(1)}%
                                  </div>
                                  <div className="text-[10px] text-[#94A3B8]">
                                    {c.l30_wins}V-{c.l30_losses}D
                                  </div>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="coh-display px-2 py-2 text-center text-sm font-bold text-[#CBD5E1]">
                              {c ? Math.round(c.apm) : '—'}
                            </td>
                            <td className="px-2 py-2 text-center text-[#CBD5E1]">
                              {c ? (
                                <>
                                  <div className="font-semibold">
                                    {Math.round(c.dmg_pm ?? 0)}/m
                                  </div>
                                  <div className="text-[10px] text-[#94A3B8]">
                                    K/D {(c.kd ?? 0).toFixed(2)}
                                  </div>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="coh-display px-2 py-2 text-center text-sm font-bold text-[#CBD5E1]">
                              {c && typeof c.pcap_ratio === 'number' && c.pcap_ratio > 0
                                ? `${c.pcap_ratio.toFixed(2)}×`
                                : '—'}
                            </td>
                            <td className="coh-display px-2 py-2 text-center text-xs font-bold text-[#CBD5E1]">
                              {c ? `${c.upset_wins}/${c.upset_opps}` : '—'}
                            </td>
                            <td className="px-3 py-2 text-[#94A3B8]">
                              {ru ? (
                                <div>
                                  <div className="font-semibold text-[#CBD5E1]">{ru.alias}</div>
                                  <div className="text-[10px]">
                                    {ru.score.toFixed(1)} pts • {ru.win_rate.toFixed(0)}%
                                  </div>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Card Grid (always on mobile; on desktop when viewMode === 'cards') */}
              <div
                className={`grid grid-cols-1 gap-2.5 bg-[#0F1115]/60 p-3 sm:grid-cols-2 lg:grid-cols-3 ${
                  viewMode === 'table' ? 'md:hidden' : ''
                }`}
              >
                {rows.map((bg) => {
                  const c = bg.champion;
                  const ru = bg.runner_up;
                  const isNew = bg.belt_status === 'new';
                  return (
                    <button
                      key={bg.icon_slug}
                      type="button"
                      onClick={() => setSelectedBg(bg)}
                      className="coh-card cursor-pointer rounded-xl p-3 text-left transition hover:border-[#F5B82E]/60"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <BgIcon slug={bg.icon_slug} name={bg.short_name} size="md" />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-white">
                              {bg.short_name}
                            </div>
                            <div className="text-[11px] text-[#94A3B8]">
                              {bg.candidates_count} candidatos
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isNew
                              ? 'border border-[#DAA520]/80 bg-[#3A2D12] text-[#FACC15]'
                              : 'bg-[#1F2430] text-[#94A3B8]'
                          }`}
                        >
                          {isNew ? 'NOVO' : `DEF ${bg.streak_weeks}s`}
                        </span>
                      </div>

                      {c && (
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <PlayerAvatar
                              alias={c.alias}
                              avatarUrl={getAvatarUrl(c.profile_id, c.steam_id)}
                              isVeterano={Boolean(c.is_veterano)}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                {c.is_veterano && <VeteranoBadge size={13} />}
                                <span className="truncate text-xs font-bold text-[#F3F4F6]">
                                  {c.alias}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#94A3B8]">
                                {Math.round(c.eff_elo)} {c.fac_mode.toUpperCase()} •{' '}
                                <span className="text-[#4ADE80]">{c.win_rate.toFixed(1)}%</span>
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="coh-display text-lg font-extrabold leading-none text-[#FACC15]">
                              {c.score.toFixed(1)}
                            </div>
                            <div className="text-[10px] text-[#94A3B8]">
                              APM {Math.round(c.apm)}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#22262E] pt-1.5 text-[11px] text-[#94A3B8]">
                        <span className="truncate">
                          <Award className="mr-1 inline h-3 w-3 text-[#64748B]" />
                          #2 {ru ? ru.alias : '—'}
                        </span>
                        <span className="shrink-0">
                          {ru ? `${ru.score.toFixed(1)} pts` : ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="px-1 text-xs text-[#94A3B8]">
        Clique em qualquer Battlegroup para ver o <strong>Top 3 completo</strong> com Bayes WR, K/D, blindados, controle de mapa e Anti-Carry.
      </p>

      <BgTop3Modal entry={selectedBg} onClose={() => setSelectedBg(null)} />
    </div>
  );
}

export default BattlegroupsPage;
