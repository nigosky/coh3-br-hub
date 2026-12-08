import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Heart,
  Maximize2,
  Pin,
  PinOff,
  Shield,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { usePortalData } from '../../context/DataContext';
import { useDrawer } from '../../context/DrawerContext';
import { usePrefs } from '../../context/PrefsContext';
import { GAME_MODES, MODE_WEIGHTS, type GameMode } from '../../lib/constants';
import { formatCompactNumber, formatDateBrt, formatIsoDatePtBr } from '../../lib/dates';
import { FACTIONS, FACTIONS_ORDER, type CanonicalFaction } from '../../lib/factions';
import { buildCoh3StatsPlayerUrl, sanitizeExternalUrl } from '../../lib/sanitize';
import type { PlayerCrossRefBundle, SteamQueueStatRaw } from '../../types/data';
import {
  BgIcon,
  CountryFlag,
  FactionPill,
  PlayerAvatar,
  SidePill,
  VeteranoBadge,
} from '../ui/Primitives';

function SpBreakdownCard({ bundle }: { bundle: PlayerCrossRefBundle }) {
  const u = bundle.unified;
  if (!u) return null;

  const anchor = u.anchor_score;
  const bonus = u.bonus_score;
  const raw = u.raw_skill_points;
  const finalSp = u.skill_points;
  const delta = u.carry_sp_delta;
  const hasCarryPenalty = delta < 0;
  const baseMax = Math.max(raw, finalSp, 1000);
  const anchorPct = Math.min(100, Math.max(0, (anchor / baseMax) * 100));
  const bonusPct = Math.min(100 - anchorPct, Math.max(0, (bonus / baseMax) * 100));

  return (
    <section className="coh-card rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
          Decomposição de Skill Points
        </h3>
        <span className="text-xs text-[#94A3B8]">
          Âncora:{' '}
          <strong className="text-[#FACC15] uppercase">
            {u.anchor_mode || '—'}
          </strong>
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-lg border border-[#302C24] bg-[#161411] p-2.5">
          <div className="text-[11px] text-[#94A3B8]">Âncora ({u.anchor_mode || '—'})</div>
          <div className="coh-display text-lg font-extrabold text-[#FACC15]">
            {Math.round(anchor)}
          </div>
        </div>
        <div className="rounded-lg border border-[#262B36] bg-[#111318] p-2.5">
          <div className="text-[11px] text-[#94A3B8]">Bônus (15%)</div>
          <div className="coh-display text-lg font-extrabold text-[#4ADE80]">
            +{Math.round(bonus)}
          </div>
        </div>
        <div className="rounded-lg border border-[#262B36] bg-[#111318] p-2.5">
          <div className="text-[11px] text-[#94A3B8]">SP Bruto</div>
          <div className="coh-display text-lg font-extrabold text-[#E5E7EB]">
            {Math.round(raw)}
          </div>
        </div>
        <div className="rounded-lg border border-[#302C24] bg-[#1B1710] p-2.5">
          <div className="text-[11px] text-[#BEB8AC]">SP Final</div>
          <div className="coh-display text-lg font-extrabold text-white">
            {Math.round(finalSp)}
            {hasCarryPenalty && (
              <span className="ml-1 text-xs font-bold text-[#F87171]">
                ({Math.round(delta)})
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#0F1115]">
        <div className="flex h-full">
          <div
            className="h-full bg-[#F5B82E]"
            style={{ width: `${anchorPct}%` }}
            title={`Âncora: ${anchor.toFixed(1)}`}
          />
          <div
            className="h-full bg-[#22C55E]"
            style={{ width: `${bonusPct}%` }}
            title={`Bônus secundário: +${bonus.toFixed(1)}`}
          />
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <span>
          Anti-Carry v4:{' '}
          <strong className={hasCarryPenalty ? 'text-[#F87171]' : 'text-[#4ADE80]'}>
            {(u.carry_mult ?? 1).toFixed(2)}×
          </strong>{' '}
          (risco {Math.round((u.carry_risk ?? 0) * 100)}%)
        </span>
        {typeof u.avg_ally_elo_gap === 'number' && (
          <span>
            Gap médio aliado:{' '}
            <strong className="text-[#CBD5E1]">
              {u.avg_ally_elo_gap >= 0 ? '+' : ''}
              {Math.round(u.avg_ally_elo_gap)} ELO
            </strong>
          </span>
        )}
      </div>

      {/* Pesos por modo */}
      <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-xs">
        {GAME_MODES.map((m: GameMode) => {
          const elo = u.mode_max_elos?.[m];
          const eff = u.mode_effective_elos?.[m];
          const isAnchor = u.anchor_mode === m;
          return (
            <div
              key={m}
              className={`rounded-lg p-2 ${
                isAnchor
                  ? u.isInactive
                    ? 'coh-anchor-inact'
                    : 'coh-anchor'
                  : 'border border-[#22262E] bg-[#0F1115]'
              }`}
            >
              <div className="text-[11px] font-bold uppercase opacity-80">
                {m} <span className="font-normal">×{MODE_WEIGHTS[m].toFixed(1)}</span>
              </div>
              <div className="coh-display mt-0.5 text-base font-extrabold">
                {elo ? Math.round(elo) : '—'}
              </div>
              {eff && elo && Math.round(eff) !== Math.round(elo) ? (
                <div className="text-[10px] text-[#F87171]">ef. {Math.round(eff)}</div>
              ) : (
                <div className="mt-0.5">
                  {u.mode_best_factions?.[m] ? (
                    <span className="text-[10px] uppercase opacity-80">
                      <FactionPill faction={u.mode_best_factions[m]} />
                    </span>
                  ) : (
                    <span className="text-[10px] opacity-50">—</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EloMatrix4x4({ bundle }: { bundle: PlayerCrossRefBundle }) {
  const steam = bundle.steam;
  if (!steam) return null;

  const lookup = (mode: GameMode, fac: CanonicalFaction): { stat: SteamQueueStatRaw; inactive: boolean } | null => {
    const key = `${mode}_${fac}`;
    const active = steam.modes?.[key];
    if (active) return { stat: active, inactive: false };
    const inact = steam.inactive_modes?.[key];
    if (inact) return { stat: inact, inactive: true };
    return null;
  };

  return (
    <section className="coh-card overflow-hidden rounded-xl">
      <div className="coh-banner flex items-center justify-between px-4 py-2.5">
        <h3 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
          Matriz 4×4 de Filas Oficiais (16 filas)
        </h3>
        <span className="text-[11px] text-[#94A3B8]">Fundo vinho = fila inativa</span>
      </div>
      <div className="coh-scroll overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#302C24] bg-[#141310] text-[#BEB8AC]">
              <th className="px-3 py-2 text-left font-bold uppercase">Facção</th>
              {GAME_MODES.map((m) => (
                <th key={m} className="coh-display px-2 py-2 text-center font-bold uppercase text-[#F5B82E]">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FACTIONS_ORDER.map((facKey) => {
              const fac = FACTIONS[facKey];
              return (
                <tr key={facKey} className="border-b border-[#22262E] last:border-b-0">
                  <td className="px-3 py-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: fac.bg,
                        borderLeft: `3px solid ${fac.accent}`,
                        color: fac.text,
                      }}
                    >
                      {fac.short}
                    </span>
                  </td>
                  {GAME_MODES.map((mode) => {
                    const hit = lookup(mode, facKey);
                    if (!hit) {
                      return (
                        <td key={mode} className="px-2 py-2 text-center text-[#4B5563]">
                          —
                        </td>
                      );
                    }
                    const { stat, inactive } = hit;
                    const total = (stat.wins || 0) + (stat.losses || 0);
                    const wr = total > 0 ? Math.round((stat.wins * 100) / total) : 0;
                    return (
                      <td
                        key={mode}
                        className={`px-2 py-2 text-center ${
                          inactive ? 'bg-[#28171D]/75 text-[#D6DAE2]' : 'bg-[#111318]'
                        }`}
                        title={`Rank Global: ${stat.rank > 0 ? `#${stat.rank}` : '—'} • ${stat.wins}V-${stat.losses}D • Últ. jogo: ${formatDateBrt(stat.lastmatchdate)}`}
                      >
                        <div className="coh-display text-sm font-extrabold text-white">
                          {stat.elo > 0 ? Math.round(stat.elo) : '—'}
                        </div>
                        <div className="text-[10px] text-[#94A3B8]">
                          {stat.wins}V-{stat.losses}D ({wr}%)
                        </div>
                        {stat.rank > 0 && (
                          <div className="text-[10px] text-[#F5B82E]/90">#{stat.rank}</div>
                        )}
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
  );
}

export function PlayerProfileContent({
  bundle,
  compact = false,
  onNavigateAway,
}: {
  bundle: PlayerCrossRefBundle;
  compact?: boolean;
  onNavigateAway?: () => void;
}) {
  const { getAvatarUrl } = usePortalData();
  const { pinnedProfileId, pinProfile, unpinProfile, isFavorite, toggleFavorite } =
    usePrefs();
  const navigate = useNavigate();

  const isPinned = pinnedProfileId === bundle.profileId;
  const isFav = isFavorite(bundle.profileId);
  const avatarUrl = getAvatarUrl(bundle.profileId, bundle.steamId);
  const coh3Url =
    sanitizeExternalUrl(bundle.unified?.coh3stats_url || bundle.steam?.coh3stats_url) ||
    buildCoh3StatsPlayerUrl(bundle.profileId);

  const aliasVariants = Array.from(
    new Set(
      [bundle.originalAlias, bundle.currentAlias]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .filter((v) => v.trim().toLowerCase() !== bundle.alias.trim().toLowerCase()),
    ),
  );

  const totalWins = bundle.unified?.wins ?? bundle.steam?.total_wins ?? 0;
  const totalLosses = bundle.unified?.losses ?? bundle.steam?.total_losses ?? 0;
  const totalGames = bundle.unified?.total ?? totalWins + totalLosses;
  const winRate =
    bundle.unified?.ratio ??
    (totalGames > 0 ? Math.round((totalWins * 100) / totalGames) : 0);
  const lastMatch = bundle.unified?.last_match_date ?? bundle.steam?.last_match_date ?? 0;
  const isInactive = Boolean(bundle.unified?.isInactive);

  return (
    <div className="space-y-4">
      {/* Cabeçalho do jogador */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <PlayerAvatar
            alias={bundle.alias}
            avatarUrl={avatarUrl}
            isVeterano={bundle.isVeterano}
            isInactive={isInactive}
            size={compact ? 'lg' : 'xl'}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {compact ? (
                <h2 className="coh-display truncate text-2xl font-extrabold text-white">
                  {bundle.alias}
                </h2>
              ) : (
                <h1 className="coh-display truncate text-3xl font-extrabold text-white">
                  {bundle.alias}
                </h1>
              )}
              <CountryFlag code={bundle.country} isExpat={bundle.isExpat} size="md" />
              {bundle.isVeterano && <VeteranoBadge size={20} />}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#BEB8AC]">
              {bundle.unified ? (
                <span className="rounded border border-[#DAA520]/60 bg-[#3A2D12] px-2 py-0.5 font-bold text-[#FACC15]">
                  #{bundle.unified.displayRank} BR
                </span>
              ) : (
                <span className="rounded border border-[#2C3240] bg-[#181B22] px-2 py-0.5 text-[#94A3B8]">
                  Sem fila calibrada (&lt;10 jogos)
                </span>
              )}
              <span
                className={`rounded px-2 py-0.5 font-semibold ${
                  isInactive
                    ? 'border border-[#AF4854] bg-[#28171D] text-[#FDA4AF]'
                    : 'border border-[#1E5635] bg-[#143020] text-[#86EFAC]'
                }`}
              >
                {isInactive ? 'Inativo' : 'Ativo'}
              </span>
              <span>Último jogo: {formatDateBrt(lastMatch)}</span>
            </div>
            {aliasVariants.length > 0 && (
              <p className="mt-1 text-xs text-[#94A3B8]">
                Também visto como: <span className="text-[#CBD5E1]">{aliasVariants.join(' · ')}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Ações rápidas */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          id={`btn-pin-profile-${bundle.profileId}`}
          onClick={() => (isPinned ? unpinProfile() : pinProfile(bundle.profileId))}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
            isPinned
              ? 'border-[#DAA520] bg-[#3A2D12] text-[#FACC15]'
              : 'border-[#2C3240] bg-[#14171E] text-[#E5E7EB] hover:border-[#F5B82E]/60'
          }`}
        >
          {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          {isPinned ? 'Desafixar Meu Perfil' : 'Fixar como Meu Perfil'}
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(bundle.profileId)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
            isFav
              ? 'border-[#EAB308]/70 bg-[#231D12] text-[#FACC15]'
              : 'border-[#2C3240] bg-[#14171E] text-[#CBD5E1] hover:border-[#F5B82E]/50'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-[#FACC15] text-[#FACC15]' : ''}`} />
          {isFav ? 'Favoritado' : 'Favoritar'}
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateAway?.();
            navigate(`/comparar?a=${bundle.profileId}`);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2C3240] bg-[#14171E] px-3 py-1.5 font-semibold text-[#CBD5E1] transition hover:border-[#F5B82E]/50 hover:text-white"
        >
          <Swords className="h-3.5 w-3.5 text-[#F5B82E]" />
          Comparar 1v1
        </button>

        {coh3Url && (
          <a
            href={coh3Url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C3240] bg-[#14171E] px-3 py-1.5 font-semibold text-[#CBD5E1] transition hover:border-[#F5B82E]/50 hover:text-white"
          >
            COH3 Stats
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="coh-card rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-[#94A3B8]">Skill Points</div>
          <div className="coh-display text-2xl font-extrabold text-[#FACC15]">
            {bundle.unified ? Math.round(bundle.unified.skill_points) : '—'}
          </div>
        </div>
        <div className="coh-card rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-[#94A3B8]">Maior ELO</div>
          <div className="coh-display text-2xl font-extrabold text-white">
            {bundle.unified?.max_elo || bundle.steam?.max_elo || '—'}
          </div>
        </div>
        <div className="coh-card rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-[#94A3B8]">Taxa PvP</div>
          <div
            className={`coh-display text-2xl font-extrabold ${
              winRate >= 55 ? 'text-[#4ADE80]' : 'text-white'
            }`}
          >
            {winRate}%
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            {totalWins.toLocaleString('pt-BR')}V – {totalLosses.toLocaleString('pt-BR')}D
          </div>
        </div>
        <div className="coh-card rounded-lg p-3 text-center">
          <div className="text-[11px] uppercase text-[#94A3B8]">Cinturões BG</div>
          <div className="coh-display text-2xl font-extrabold text-[#F5B82E]">
            {bundle.battlegroupBelts.length}
          </div>
          <div className="text-[11px] text-[#94A3B8]">
            {totalGames.toLocaleString('pt-BR')} jogos totais
          </div>
        </div>
      </div>

      {/* Decomposição de Skill Points */}
      <SpBreakdownCard bundle={bundle} />

      {/* Matriz 4×4 completa */}
      <EloMatrix4x4 bundle={bundle} />

      {/* Cinturões atuais de Battlegroup */}
      {bundle.battlegroupBelts.length > 0 && (
        <section className="coh-card rounded-xl p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="coh-display flex items-center gap-1.5 text-sm font-extrabold uppercase text-[#F5B82E]">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Cinturões Atuais por Battlegroup ({bundle.battlegroupBelts.length})
            </h3>
            <Link
              to={`/battlegroups?q=${encodeURIComponent(bundle.alias)}`}
              onClick={onNavigateAway}
              className="text-xs font-semibold text-[#F5B82E] hover:underline"
            >
              Ver painel
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {bundle.battlegroupBelts.map((bg) => (
              <Link
                key={bg.icon_slug}
                to={`/battlegroups?q=${encodeURIComponent(bg.short_name)}`}
                onClick={onNavigateAway}
                className="inline-flex items-center gap-2 rounded-lg border border-[#302C24] bg-[#161411] px-2.5 py-1.5 text-xs transition hover:border-[#F5B82E]/70"
              >
                <BgIcon slug={bg.icon_slug} name={bg.short_name} size="sm" />
                <div>
                  <div className="font-bold text-white">{bg.short_name}</div>
                  <div className="text-[11px] text-[#BEB8AC]">
                    {bg.faction_short} • {bg.champion?.score.toFixed(1)} pts
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Duplas 2v2 ativas */}
      {bundle.teams2v2.length > 0 && (
        <section className="coh-card rounded-xl p-4">
          <h3 className="coh-display mb-2.5 flex items-center gap-1.5 text-sm font-extrabold uppercase text-[#F5B82E]">
            <Users className="h-4 w-4" aria-hidden="true" />
            Duplas 2v2 Arranjadas Ativas ({bundle.teams2v2.length})
          </h3>
          <div className="space-y-2">
            {bundle.teams2v2.map((t) => {
              const partner = t.players.find((p) => p.profile_id !== bundle.profileId);
              return (
                <div
                  key={t.pair_key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#403623] bg-[#231D12] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#FACC15]">#{t.displayRank}</span>{' '}
                    <span className="font-semibold text-white">
                      com {partner?.alias ?? 'Parceiro BR'}
                    </span>
                    <div className="text-[11px] text-[#BEB8AC]">
                      {t.wins}V-{t.losses}D ({t.ratio}%) • {t.total} jogos
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {t.axis_elo !== null && <SidePill side="axis" elo={t.axis_elo} />}
                    {t.allies_elo !== null && <SidePill side="allies" elo={t.allies_elo} />}
                    <span className="coh-display ml-1 text-base font-extrabold text-[#FACC15]">
                      {Math.round(t.avg_elo)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Resumo no último Boletim Diário */}
      {bundle.dailyRecap && (
        <section className="coh-card rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
              Último Boletim Diário ({formatIsoDatePtBr(bundle.dailyDateBrt)})
            </h3>
            <Link
              to="/boletim"
              onClick={onNavigateAway}
              className="text-xs font-semibold text-[#F5B82E] hover:underline"
            >
              Abrir boletim
            </Link>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-[#0F1115] p-2">
              <div className="text-[#94A3B8]">Placar</div>
              <div className="font-bold text-white">
                {bundle.dailyRecap.wins}V-{bundle.dailyRecap.losses}D ({bundle.dailyRecap.win_rate}%)
              </div>
            </div>
            <div className="rounded-lg bg-[#0F1115] p-2">
              <div className="text-[#94A3B8]">Δ ELO</div>
              <div
                className={`font-bold ${
                  bundle.dailyRecap.elo_delta >= 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                }`}
              >
                {bundle.dailyRecap.elo_delta >= 0 ? '+' : ''}
                {bundle.dailyRecap.elo_delta}
              </div>
            </div>
            <div className="rounded-lg bg-[#0F1115] p-2">
              <div className="text-[#94A3B8]">Dano Total</div>
              <div className="font-bold text-white">
                {formatCompactNumber(bundle.dailyRecap.total_dmg)}
              </div>
            </div>
            <div className="rounded-lg bg-[#0F1115] p-2">
              <div className="text-[#94A3B8]">Blind. / Squads</div>
              <div className="font-bold text-white">
                {bundle.dailyRecap.total_vkills} / {bundle.dailyRecap.total_sqkills}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export function PlayerProfileDrawer() {
  const { activePlayerId, closePlayerDrawer } = useDrawer();
  const { getPlayerBundle } = usePortalData();

  useEffect(() => {
    if (activePlayerId === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activePlayerId]);

  if (activePlayerId === null) return null;

  const bundle = getPlayerBundle(activePlayerId);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={bundle ? `Perfil de ${bundle.alias}` : 'Perfil do jogador'}
      onClick={(e) => {
        if (e.target === e.currentTarget) closePlayerDrawer();
      }}
    >
      <div className="coh-scroll animate-drawer-in flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#302C24] bg-[#0F1115] shadow-2xl">
        <div className="coh-banner sticky top-0 z-10 flex items-center justify-between px-4 py-3">
          <span className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
            Perfil do Veterano
          </span>
          <div className="flex items-center gap-2">
            {bundle && (
              <Link
                to={`/jogador/${bundle.profileId}`}
                onClick={closePlayerDrawer}
                className="inline-flex items-center gap-1 rounded-md border border-[#2C3240] bg-[#111318] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] transition hover:border-[#F5B82E]/60 hover:text-white"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                Página cheia
              </Link>
            )}
            <button
              type="button"
              id="btn-close-profile-drawer"
              onClick={closePlayerDrawer}
              aria-label="Fechar perfil"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#2C3240] bg-[#181B22] px-2.5 py-1 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              Fechar
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {bundle ? (
            <PlayerProfileContent
              bundle={bundle}
              compact
              onNavigateAway={closePlayerDrawer}
            />
          ) : (
            <div className="coh-card rounded-xl p-8 text-center">
              <p className="coh-display text-lg font-bold uppercase text-white">
                Jogador não encontrado
              </p>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Este perfil não está disponível nas contas principais contabilizadas nesta versão.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
