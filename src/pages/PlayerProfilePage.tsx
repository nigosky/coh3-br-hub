import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePortalData } from '../context/DataContext';
import { usePageSeo } from '../lib/seo';
import { PlayerProfileContent } from '../components/profile/PlayerProfileView';
import { EmptyState } from '../components/ui/Primitives';

export function PlayerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { getPlayerBundle } = usePortalData();

  const parsedId = id && /^\d{1,12}$/.test(id) ? Number(id) : NaN;
  const bundle = Number.isSafeInteger(parsedId) && parsedId > 0 ? getPlayerBundle(parsedId) : null;

  usePageSeo(
    bundle ? bundle.alias : 'Jogador não encontrado',
    bundle
      ? `Perfil completo de ${bundle.alias} no Ranking Unificado CoH3 Brasil: Skill Points, matriz 4×4 de 16 filas oficiais, cinturões Battlegroup e duplas 2v2.`
      : 'Perfil não disponível entre as contas principais contabilizadas nesta versão.',
  );

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BEB8AC] transition hover:text-[#FACC15]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Voltar ao Ranking Unificado
      </Link>

      {bundle ? (
        <div className="coh-panel rounded-2xl p-4 sm:p-6">
          <PlayerProfileContent bundle={bundle} />
        </div>
      ) : (
        <EmptyState
          title="Jogador não encontrado"
          description="Este perfil não existe ou não faz parte das contas principais exibidas nesta versão do portal."
          action={
            <Link
              to="/"
              className="inline-flex items-center rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15]"
            >
              Ir para o Ranking Unificado
            </Link>
          }
        />
      )}
    </div>
  );
}

export default PlayerProfilePage;
