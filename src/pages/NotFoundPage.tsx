import { Link } from 'react-router-dom';
import { usePageSeo } from '../lib/seo';
import { EmptyState } from '../components/ui/Primitives';

export function NotFoundPage() {
  usePageSeo(
    'Página não encontrada',
    'A rota acessada não existe no portal CoH3 Brasil • Veteranos.',
  );

  return (
    <div className="mx-auto max-w-lg py-10">
      <EmptyState
        title="404 — Página não encontrada"
        description="O endereço acessado não existe no portal dos Veteranos CoH3 Brasil."
        action={
          <Link
            to="/"
            className="inline-flex items-center rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2 text-xs font-bold uppercase text-[#FACC15]"
          >
            Voltar ao Ranking Unificado
          </Link>
        }
      />
    </div>
  );
}

export default NotFoundPage;
