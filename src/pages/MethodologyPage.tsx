import { useMemo, useState } from 'react';
import { Calculator, Clock, Info, Scale, ShieldCheck } from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { useDrawer } from '../context/DrawerContext';
import {
  GAME_MODES,
  MODE_WEIGHTS,
  UPDATE_SCHEDULE_BRT,
  type GameMode,
} from '../lib/constants';
import { usePageSeo } from '../lib/seo';
import { calculateSkillPoints, estimateRank } from '../lib/skillPoints';

export function MethodologyPage() {
  const { data } = usePortalData();
  const { openPlayerDrawer } = useDrawer();

  usePageSeo(
    'Metodologia & Simulador',
    'Fórmula oficial de Skill Points, Sistema Anti-Carry v4, política de contas principais, horários BRT e simulador interativo.',
  );

  const [elos, setElos] = useState<Record<GameMode, string>>({
    '1v1': '1480',
    '2v2': '1550',
    '3v3': '1410',
    '4v4': '1350',
  });

  const simResult = useMemo(() => {
    const parsed: Partial<Record<GameMode, number>> = {};
    for (const m of GAME_MODES) {
      const n = Number(elos[m]);
      if (Number.isFinite(n) && n > 0) parsed[m] = n;
    }
    return calculateSkillPoints(parsed);
  }, [elos]);

  const rankEstimate = useMemo(() => {
    if (!data || simResult.validModesCount === 0) return null;
    return estimateRank(simResult.totalExact, data.unified.active);
  }, [data, simResult]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="coh-display text-2xl font-extrabold tracking-wide text-[#F5B82E] uppercase sm:text-3xl">
          Metodologia & Simulador de Skill Points
        </h1>
        <p className="mt-0.5 text-xs text-[#94A3B8] sm:text-sm">
          Entenda como o Ranking Unificado equilibra 1v1, 2v2, 3v3 e 4v4, aplica o Anti-Carry v4 e simula sua posição em tempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Fórmula de Skill Points */}
        <section className="coh-panel space-y-4 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#F5B82E]" aria-hidden="true" />
            <h2 className="coh-display text-lg font-extrabold uppercase text-[#F5B82E]">
              1. Fórmula de Skill Points (Âncora + Bônus)
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-[#CBD5E1]">
            Em cada modo (<strong className="text-white">1v1, 2v2, 3v3, 4v4</strong>), selecionamos o
            maior ELO entre as 4 facções que tenha pelo menos{' '}
            <strong className="text-white">10 partidas calibradas</strong>. O excedente acima da
            base <strong className="text-white">1000</strong> é multiplicado pelo peso do modo:
          </p>

          <div className="grid grid-cols-4 gap-2 text-center">
            {GAME_MODES.map((m) => (
              <div
                key={m}
                className="rounded-lg border border-[#302C24] bg-[#161411] p-2.5"
              >
                <div className="text-xs font-bold uppercase text-[#94A3B8]">{m}</div>
                <div
                  className={`coh-display text-xl font-extrabold ${
                    MODE_WEIGHTS[m] > 1 ? 'text-[#FACC15]' : 'text-white'
                  }`}
                >
                  ×{MODE_WEIGHTS[m].toFixed(1).replace('.', ',')}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#2C3240] bg-[#0F1115] p-3.5 font-mono text-xs leading-relaxed text-[#E5E7EB]">
            <div>P_m = 1000 + (ELO_m_efetivo − 1000) × peso_m</div>
            <div className="mt-1 text-[#FACC15]">
              Skill Points = max(P_m) + 0,15 × Σ max(0, P_outros − 1000)
            </div>
          </div>

          <ul className="space-y-1.5 text-xs text-[#94A3B8]">
            <li>
              • <strong className="text-[#E5E7EB]">Modo Âncora:</strong> é o modo com maior{' '}
              <code>P_m</code>, destacado em dourado na tabela.
            </li>
            <li>
              • <strong className="text-[#E5E7EB]">Bônus não-punitivo (15%):</strong> modos extras
              acima de 1000 somam pontos; nenhum modo reduz seu Skill Points.
            </li>
            <li>
              • <strong className="text-[#E5E7EB]">Histórico de jogos:</strong> a coluna{' '}
              <code>JOGOS / TAXA</code> soma todo o histórico PvP oficial da conta desde o lançamento.
            </li>
          </ul>
        </section>

        {/* Simulador Interativo */}
        <section className="coh-panel space-y-4 rounded-xl border-[#DAA520]/45 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#FACC15]" aria-hidden="true" />
            <h2 className="coh-display text-lg font-extrabold uppercase text-[#FACC15]">
              Simulador Interativo de Skill Points
            </h2>
          </div>

          <p className="text-xs text-[#94A3B8]">
            Informe seu melhor ELO em cada modo (deixe em branco ou <code>0</code> se não tiver 10 jogos na fila):
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {GAME_MODES.map((m) => (
              <label key={m} className="block text-xs">
                <span className="font-bold uppercase text-[#CBD5E1]">
                  {m} <span className="text-[#94A3B8]">(×{MODE_WEIGHTS[m].toFixed(1)})</span>
                </span>
                <input
                  id={`sim-elo-${m}`}
                  type="number"
                  min={0}
                  max={3500}
                  step={10}
                  value={elos[m]}
                  onChange={(e) =>
                    setElos((prev) => ({ ...prev, [m]: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#2C3240] bg-[#0F1115] px-2.5 py-2 text-sm font-bold text-white outline-none focus:border-[#F5B82E]"
                />
              </label>
            ))}
          </div>

          {/* Resultado */}
          <div className="rounded-xl border border-[#DAA520]/60 bg-[#1B1710] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#BEB8AC]">
                  Modo Âncora:{' '}
                  <strong className="text-[#FACC15] uppercase">
                    {simResult.anchorMode ?? '—'}
                  </strong>{' '}
                  {simResult.anchorMode && `(${simResult.anchorScore.toFixed(1)})`}
                </div>
                <div className="mt-0.5 text-xs text-[#BEB8AC]">
                  Bônus secundário:{' '}
                  <strong className="text-[#4ADE80]">
                    +{simResult.bonusScore.toFixed(1)} SP
                  </strong>
                </div>
                {rankEstimate && (
                  <div className="mt-1.5 text-xs text-[#E5E7EB]">
                    Posição estimada entre ativos:{' '}
                    <strong className="text-[#FACC15]">
                      #{rankEstimate.estimatedRank}
                    </strong>{' '}
                    de {rankEstimate.totalActive}
                  </div>
                )}
              </div>

              <div className="text-right">
                <div
                  id="sim-total-sp"
                  className="coh-display text-4xl font-extrabold leading-none text-[#FACC15]"
                >
                  {simResult.totalRounded}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold uppercase text-[#BEB8AC]">
                  Skill Points ({simResult.totalExact.toFixed(1)})
                </div>
              </div>
            </div>

            {rankEstimate && (rankEstimate.above || rankEstimate.below) && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-[#DAA520]/25 pt-2.5 text-[11px] text-[#BEB8AC]">
                {rankEstimate.above && (
                  <button
                    type="button"
                    onClick={() => openPlayerDrawer(rankEstimate.above!.profile_id)}
                    className="cursor-pointer rounded bg-black/30 px-2 py-1 hover:text-[#FACC15]"
                  >
                    Logo acima: <strong>#{rankEstimate.above.displayRank} {rankEstimate.above.alias}</strong> ({Math.round(rankEstimate.above.skill_points)})
                  </button>
                )}
                {rankEstimate.below && (
                  <button
                    type="button"
                    onClick={() => openPlayerDrawer(rankEstimate.below!.profile_id)}
                    className="cursor-pointer rounded bg-black/30 px-2 py-1 hover:text-[#FACC15]"
                  >
                    Logo abaixo: <strong>#{rankEstimate.below.displayRank} {rankEstimate.below.alias}</strong> ({Math.round(rankEstimate.below.skill_points)})
                  </button>
                )}
              </div>
            )}
          </div>

          {simResult.modes.length > 0 && (
            <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
              {simResult.modes.map((m) => (
                <div
                  key={m.mode}
                  className={`rounded-lg p-2 ${
                    m.isAnchor
                      ? 'coh-anchor'
                      : 'border border-[#22262E] bg-[#0F1115] text-[#CBD5E1]'
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase">{m.mode}</div>
                  <div className="coh-display text-sm font-extrabold">
                    {m.elo > 0 ? Math.round(m.weightedScore) : '—'}
                  </div>
                  <div className="text-[10px] opacity-80">
                    {m.isAnchor
                      ? 'Âncora'
                      : m.bonusContribution > 0
                        ? `+${m.bonusContribution.toFixed(1)}`
                        : '0'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Anti-Carry v4 + Política v1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="coh-panel space-y-3 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
            <h2 className="coh-display text-lg font-extrabold uppercase text-[#F5B82E]">
              2. Sistema Anti-Carry v4
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#CBD5E1]">
            Compartilhado entre o <strong>Ranking Unificado</strong> e os{' '}
            <strong>Campeões por Battlegroup</strong>, o Anti-Carry protege a integridade das
            filas de equipe sem prejudicar quem carrega ou tem paridade solo:
          </p>
          <ul className="space-y-1.5 text-xs text-[#94A3B8]">
            <li>
              • <strong className="text-[#4ADE80]">1v1 100% intacto:</strong> nenhuma deflação é
              aplicada no modo solo.
            </li>
            <li>
              • <strong className="text-[#E5E7EB]">Proteção ao carregador real:</strong> quem tem
              ELO compatível no 1v1 ou puxa a média do time não sofre penalidade.
            </li>
            <li>
              • <strong className="text-[#F87171]">Deflação em team games:</strong> contas que
              dependem de parceiros muito acima do seu nível solo têm o excedente acima de 1000 em
              2v2/3v3/4v4 reduzido proporcionalmente.
            </li>
          </ul>
        </section>

        <section className="coh-panel space-y-3 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-[#F5B82E]" aria-hidden="true" />
            <h2 className="coh-display text-lg font-extrabold uppercase text-[#F5B82E]">
              3. Contas Principais & Inatividade
            </h2>
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[#CBD5E1]">
            <li>
              • <strong className="text-white">Contas principais (v1):</strong> nesta versão do
              portal público, contas secundárias/smurfs são ocultadas para exibir um ranking limpo
              apenas com as contas principais de cada veterano.
            </li>
            <li>
              • <strong className="text-white">Zona de Inativos (vinho):</strong> jogadores sem
              nenhuma fila ativa no período permanecem listados abaixo dos ativos com fundo vinho.
            </li>
            <li>
              • <strong className="text-white">Times Arranjados 2v2:</strong> exige pelo menos{' '}
              <strong>10 jogos juntos</strong> e atividade nos últimos{' '}
              <strong>30 dias</strong> (média simples de Eixo + Aliados).
            </li>
          </ul>
        </section>
      </div>

      {/* Horários BRT */}
      <section className="coh-panel overflow-hidden rounded-xl">
        <div className="coh-banner flex items-center gap-2 px-4 py-2.5">
          <Clock className="h-4 w-4 text-[#F5B82E]" aria-hidden="true" />
          <h2 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
            Agenda Automática de Atualização (BRT)
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">
          {UPDATE_SCHEDULE_BRT.map((item) => (
            <div key={item.id} className="coh-card rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="coh-display text-lg font-extrabold text-[#FACC15]">
                  {item.time}
                </span>
                <span className="rounded border border-[#2C3240] bg-[#0F1115] px-2 py-0.5 text-[11px] font-semibold text-[#CBD5E1]">
                  {item.frequency}
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold text-white">{item.title}</div>
              <p className="mt-1 text-xs text-[#94A3B8]">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default MethodologyPage;
