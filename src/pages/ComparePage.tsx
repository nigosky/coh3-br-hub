import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, Check, Copy, Shield, Swords } from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import { GAME_MODES, type GameMode } from '../lib/constants';
import { FACTIONS, FACTIONS_ORDER, type CanonicalFaction } from '../lib/factions';
import { usePageSeo } from '../lib/seo';
import type { PlayerCrossRefBundle } from '../types/data';
import {
  CountryFlag,
  EmptyState,
  PlayerAvatar,
  VeteranoBadge,
} from '../components/ui/Primitives';

function CompareBarRow({
  label,
  valA,
  valB,
  format = (n: number) => String(Math.round(n)),
  higherIsBetter = true,
}: {
  label: string;
  valA: number | null;
  valB: number | null;
  format?: (n: number) => string;
  higherIsBetter?: boolean;
}) {
  const numA = valA ?? 0;
  const numB = valB ?? 0;
  const maxVal = Math.max(numA, numB, 1);
  const pctA = valA !== null ? Math.min(100, Math.round((numA / maxVal) * 100)) : 0;
  const pctB = valB !== null ? Math.min(100, Math.round((numB / maxVal) * 100)) : 0;

  const aWins =
    valA !== null && valB !== null && (higherIsBetter ? numA > numB : numA < numB);
  const bWins =
    valA !== null && valB !== null && (higherIsBetter ? numB > numA : numB < numA);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span
          className={`coh-display text-sm font-extrabold ${
            aWins ? 'text-[#FACC15]' : 'text-[#E5E7EB]'
          }`}
        >
          {valA !== null ? format(valA) : '—'}
        </span>
        <span className="font-semibold uppercase text-[#94A3B8]">{label}</span>
        <span
          className={`coh-display text-sm font-extrabold ${
            bWins ? 'text-[#4ADE80]' : 'text-[#E5E7EB]'
          }`}
        >
          {valB !== null ? format(valB) : '—'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <div className="flex h-2 justify-end overflow-hidden rounded-l-full bg-[#0F1115]">
          <div
            className={`h-full rounded-l-full ${aWins ? 'bg-[#F5B82E]' : 'bg-[#64748B]'}`}
            style={{ width: `${pctA}%` }}
          />
        </div>
        <div className="flex h-2 justify-start overflow-hidden rounded-r-full bg-[#0F1115]">
          <div
            className={`h-full rounded-r-full ${bWins ? 'bg-[#22C55E]' : 'bg-[#64748B]'}`}
            style={{ width: `${pctB}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function ComparePage() {
  const { data, getPlayerBundle, getAvatarUrl, isMainProfile } = usePortalData();
  const { openPlayerDrawer } = useDrawer();
  const [params, setParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  usePageSeo(
    'Comparador 1v1',
    'Compare dois Veteranos de Company of Heroes 3 Brasil lado a lado: Skill Points, modos 1v1–4v4, matriz por facção e cinturões.',
  );

  const playerOptions = useMemo(() => {
    if (!data) return [];
    const seen = new Set<number>();
    const list: Array<{ profileId: number; alias: string; rank: number | null }> = [];
    for (const u of data.unified.all) {
      seen.add(u.profile_id);
      list.push({
        profileId: u.profile_id,
        alias: u.alias,
        rank: u.displayRank,
      });
    }
    for (const s of data.steam.players) {
      if (seen.has(s.profile_id)) continue;
      list.push({
        profileId: s.profile_id,
        alias: s.alias,
        rank: null,
      });
    }
    return list;
  }, [data]);

  const rawA = params.get('a');
  const rawB = params.get('b');
  const defaultA = playerOptions[0]?.profileId ?? null;
  const defaultB = playerOptions[1]?.profileId ?? playerOptions[0]?.profileId ?? null;

  const parseValid = (raw: string | null, fallback: number | null): number | null => {
    if (raw && /^\d{1,12}$/.test(raw)) {
      const n = Number(raw);
      if (isMainProfile(n)) return n;
    }
    return fallback;
  };

  const idA = parseValid(rawA, defaultA);
  const idB = parseValid(rawB, defaultB);
  const invalidRequested =
    (rawA !== null && (!/^\d{1,12}$/.test(rawA) || !isMainProfile(Number(rawA)))) ||
    (rawB !== null && (!/^\d{1,12}$/.test(rawB) || !isMainProfile(Number(rawB))));

  const bundleA: PlayerCrossRefBundle | null = idA !== null ? getPlayerBundle(idA) : null;
  const bundleB: PlayerCrossRefBundle | null = idB !== null ? getPlayerBundle(idB) : null;

  const setPair = (nextA: number | null, nextB: number | null) => {
    const next = new URLSearchParams();
    if (nextA !== null) next.set('a', String(nextA));
    if (nextB !== null) next.set('b', String(nextB));
    setParams(next, { replace: true });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  if (!data) return null;

  const renderHeaderCard = (
    bundle: PlayerCrossRefBundle | null,
    sideLabel: string,
    accentCls: string,
  ) => {
    if (!bundle) return null;
    return (
      <div className={`coh-card rounded-xl p-4 ${accentCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <PlayerAvatar
              alias={bundle.alias}
              avatarUrl={getAvatarUrl(bundle.profileId, bundle.steamId)}
              isVeterano={bundle.isVeterano}
              isInactive={Boolean(bundle.unified?.isInactive)}
              size="lg"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase text-[#94A3B8]">
                {sideLabel}
              </div>
              <button
                type="button"
                onClick={() => openPlayerDrawer(bundle.profileId)}
                className="coh-display flex cursor-pointer items-center gap-1.5 truncate text-xl font-extrabold text-white hover:text-[#FACC15]"
              >
                <span className="truncate">{bundle.alias}</span>
                <CountryFlag code={bundle.country} isExpat={bundle.isExpat} />
                {bundle.isVeterano && <VeteranoBadge size={16} />}
              </button>
              <div className="text-xs text-[#BEB8AC]">
                {bundle.unified
                  ? `#${bundle.unified.displayRank} BR • Âncora ${bundle.unified.anchor_mode.toUpperCase()}`
                  : 'Sem fila calibrada'}
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="coh-display text-3xl font-extrabold leading-none text-[#FACC15]">
              {bundle.unified ? Math.round(bundle.unified.skill_points) : '—'}
            </div>
            <div className="text-[10px] uppercase text-[#94A3B8]">Skill Pts</div>
          </div>
        </div>
      </div>
    );
  };

  const getModeElo = (b: PlayerCrossRefBundle | null, m: GameMode): number | null => {
    const v = b?.unified?.mode_max_elos?.[m];
    return typeof v === 'number' && v > 0 ? v : null;
  };

  const getFactionModeElo = (
    b: PlayerCrossRefBundle | null,
    m: GameMode,
    fac: CanonicalFaction,
  ): number | null => {
    const key = `${m}_${fac}`;
    const stat = b?.steam?.modes?.[key] ?? b?.steam?.inactive_modes?.[key];
    return stat && stat.elo > 0 ? stat.elo : null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="coh-display flex items-center gap-2 text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
            <Swords className="h-6 w-6" aria-hidden="true" />
            Comparador Head-to-Head (1v1)
          </h1>
          <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
            Compare dois veteranos principais lado a lado em Skill Points, modos, facções e cinturões.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void copyLink()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2C3240] bg-[#14171E] px-3 py-2 text-xs font-semibold text-[#CBD5E1] transition hover:border-[#F5B82E]/60 hover:text-white"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[#F5B82E]" />
          )}
          {copied ? 'Link copiado!' : 'Copiar link do duelo'}
        </button>
      </div>

      {invalidRequested && (
        <div className="rounded-lg border border-[#AF4854]/60 bg-[#28171D] px-3.5 py-2 text-xs text-[#FDA4AF]">
          Um dos IDs informados na URL não pertence às contas principais disponíveis na v1 e foi substituído.
        </div>
      )}

      {/* Seletores */}
      <section className="coh-card grid grid-cols-1 items-end gap-3 rounded-xl p-4 md:grid-cols-[1fr_auto_1fr]">
        <label className="block text-xs">
          <span className="font-bold uppercase text-[#F5B82E]">Jogador A (Ouro)</span>
          <select
            id="compare-select-a"
            value={idA ?? ''}
            onChange={(e) => setPair(Number(e.target.value), idB)}
            className="mt-1 w-full rounded-lg border border-[#2C3240] bg-[#0F1115] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-[#F5B82E]"
          >
            {playerOptions.map((opt) => (
              <option key={opt.profileId} value={opt.profileId}>
                {opt.rank ? `#${opt.rank} — ` : ''}
                {opt.alias}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          id="btn-compare-swap"
          onClick={() => setPair(idB, idA)}
          aria-label="Inverter jogadores"
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#302C24] bg-[#161411] px-3 text-xs font-bold text-[#F5B82E] transition hover:border-[#F5B82E]"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          <span className="md:hidden">Inverter</span>
        </button>

        <label className="block text-xs">
          <span className="font-bold uppercase text-[#4ADE80]">Jogador B (Verde BR)</span>
          <select
            id="compare-select-b"
            value={idB ?? ''}
            onChange={(e) => setPair(idA, Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[#2C3240] bg-[#0F1115] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-[#22C55E]"
          >
            {playerOptions.map((opt) => (
              <option key={opt.profileId} value={opt.profileId}>
                {opt.rank ? `#${opt.rank} — ` : ''}
                {opt.alias}
              </option>
            ))}
          </select>
        </label>
      </section>

      {!bundleA || !bundleB ? (
        <EmptyState title="Selecione dois veteranos para comparar" />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {renderHeaderCard(bundleA, 'Veterano A', 'border-t-2 border-t-[#F5B82E]')}
            {renderHeaderCard(bundleB, 'Veterano B', 'border-t-2 border-t-[#22C55E]')}
          </div>

          {/* Barras Comparativas */}
          <section className="coh-panel space-y-4 rounded-xl p-4 sm:p-5">
            <h2 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
              Comparativo Geral & Modos
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <CompareBarRow
                label="Skill Points"
                valA={bundleA.unified?.skill_points ?? null}
                valB={bundleB.unified?.skill_points ?? null}
              />
              <CompareBarRow
                label="Taxa de Vitória (PvP)"
                valA={bundleA.unified?.ratio ?? null}
                valB={bundleB.unified?.ratio ?? null}
                format={(n) => `${Math.round(n)}%`}
              />
              {GAME_MODES.map((m) => (
                <CompareBarRow
                  key={m}
                  label={`Melhor ELO ${m.toUpperCase()}`}
                  valA={getModeElo(bundleA, m)}
                  valB={getModeElo(bundleB, m)}
                />
              ))}
              <CompareBarRow
                label="Total de Jogos PvP"
                valA={bundleA.unified?.total ?? null}
                valB={bundleB.unified?.total ?? null}
                format={(n) => n.toLocaleString('pt-BR')}
              />
              <CompareBarRow
                label="Cinturões Battlegroup"
                valA={bundleA.battlegroupBelts.length}
                valB={bundleB.battlegroupBelts.length}
              />
              <CompareBarRow
                label="Multiplicador Anti-Carry"
                valA={bundleA.unified?.carry_mult ?? null}
                valB={bundleB.unified?.carry_mult ?? null}
                format={(n) => `${n.toFixed(2)}×`}
              />
            </div>
          </section>

          {/* Matriz 4x4 comparativa */}
          <section className="coh-panel overflow-hidden rounded-xl">
            <div className="coh-banner flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#F5B82E]" aria-hidden="true" />
                <h2 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
                  Confronto por Facção × Modo (16 filas)
                </h2>
              </div>
              <span className="text-xs text-[#BEB8AC]">
                {bundleA.alias} vs {bundleB.alias}
              </span>
            </div>

            <div className="coh-scroll overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-xs">
                <thead>
                  <tr className="coh-gold-rule bg-[#161411] text-[#F5B82E]">
                    <th className="coh-display px-3 py-2 text-left uppercase">FACÇÃO</th>
                    {GAME_MODES.map((m) => (
                      <th key={m} className="coh-display px-2 py-2 text-center uppercase">
                        {m}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {FACTIONS_ORDER.map((fk, idx) => {
                    const fac = FACTIONS[fk];
                    return (
                      <tr
                        key={fk}
                        className={idx % 2 === 0 ? 'coh-row-even' : 'coh-row-odd'}
                      >
                        <td className="px-3 py-2.5">
                          <span
                            className="inline-flex rounded px-2 py-0.5 text-xs font-bold"
                            style={{
                              backgroundColor: fac.bg,
                              borderLeft: `3px solid ${fac.accent}`,
                              color: fac.text,
                            }}
                          >
                            {fac.label}
                          </span>
                        </td>
                        {GAME_MODES.map((m) => {
                          const ea = getFactionModeElo(bundleA, m, fk);
                          const eb = getFactionModeElo(bundleB, m, fk);
                          const aWin = ea !== null && (eb === null || ea > eb);
                          const bWin = eb !== null && (ea === null || eb > ea);
                          return (
                            <td key={m} className="px-2 py-2.5 text-center">
                              <span
                                className={`coh-display text-sm font-extrabold ${
                                  aWin ? 'text-[#FACC15]' : 'text-[#94A3B8]'
                                }`}
                              >
                                {ea ?? '—'}
                              </span>
                              <span className="mx-1.5 text-[#4B5563]">×</span>
                              <span
                                className={`coh-display text-sm font-extrabold ${
                                  bWin ? 'text-[#4ADE80]' : 'text-[#94A3B8]'
                                }`}
                              >
                                {eb ?? '—'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default ComparePage;
