import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, ExternalLink, Radar } from 'lucide-react';
import { RADAR_REPO_URL, TRACKER_REPO_URL } from '../lib/constants';
import { usePageSeo } from '../lib/seo';

export function RoadmapPage({ product }: { product: 'tracker' | 'radar' }) {
  const isTracker = product === 'tracker';
  const title = isTracker ? 'Tracker de Partidas' : 'Radar de Lobby Ao Vivo';
  const phase = isTracker ? 'Fase v2' : 'Fase v3';
  const repoUrl = isTracker ? TRACKER_REPO_URL : RADAR_REPO_URL;
  const repoLabel = isTracker ? 'nigosky/coh3-br-tracker' : 'nigosky/coh3-br-lobby-radar';

  usePageSeo(
    `${title} (Em breve)`,
    `Próxima etapa do portal CoH3 Brasil • Veteranos: integração do ${title} (${repoLabel}).`,
  );

  const Icon = isTracker ? Activity : Radar;
  const features = isTracker
    ? [
        'Feed aberto com as últimas partidas PvP concluídas pelos Veteranos brasileiros.',
        'Variação de ELO por partida, mapa, duração e composição de facções/Battlegroups.',
        'Filtros por jogador, modo (1v1–4v4) e links diretos de replay no COH3 Stats e cohdb.',
      ]
    : [
        'Visualização aberta das salas e lobbies ativos dos Veteranos fora do Discord.',
        'Indicador de partida em andamento, mapa, balanceamento estimado e tempo de espera.',
        'Integração direta com o perfil de cada veterano no Ranking Unificado.',
      ];

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BEB8AC] transition hover:text-[#FACC15]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Voltar ao Ranking Unificado
      </Link>

      <div className="coh-panel overflow-hidden rounded-2xl border-[#302C24]">
        <div className="coh-banner flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DAA520]/60 bg-[#3A2D12] text-[#FACC15]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="rounded border border-dashed border-[#475569] px-2 py-0.5 text-[11px] font-bold uppercase text-[#BEB8AC]">
                {phase} • Em breve
              </span>
              <h1 className="coh-display mt-1 text-2xl font-extrabold text-[#F5B82E] uppercase">
                {title}
              </h1>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed text-[#CBD5E1]">
            Nesta v1 o portal entrega o <strong>Ranking Unificado</strong> completo e suas variações
            (Times 2v2, Campeões por Battlegroup, Boletim Diário e 16 Filas Oficiais). O{' '}
            <strong>{title}</strong> será integrado na <strong>{phase}</strong> aproveitando os dados
            de{' '}
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#FACC15] hover:underline"
            >
              {repoLabel}
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </p>

          <div className="coh-card rounded-xl p-4">
            <h2 className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
              O que está previsto para esta aba
            </h2>
            <ul className="mt-2.5 space-y-2 text-xs text-[#CBD5E1]">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B82E]" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/"
              className="rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15] transition hover:bg-[#4B3A18]"
            >
              Explorar Ranking Unificado
            </Link>
            <Link
              to="/boletim"
              className="rounded-lg border border-[#2C3240] bg-[#14171E] px-4 py-2 text-xs font-semibold text-[#E5E7EB] transition hover:border-[#F5B82E]/50"
            >
              Ver Boletim Diário
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RoadmapPage;
