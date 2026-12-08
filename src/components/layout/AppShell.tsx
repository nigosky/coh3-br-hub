import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Download,
  ExternalLink,
  Grid2x2,
  Menu,
  Newspaper,
  Radar,
  RefreshCw,
  Search,
  Shield,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { usePortalData } from '../../context/DataContext';
import { useDrawer } from '../../context/DrawerContext';
import { SITE_TAGLINE, SITE_TITLE, SOURCE_REPO_URL } from '../../lib/constants';
import { formatDateTimeBrt } from '../../lib/dates';
import { VeteranoBadge } from '../ui/Primitives';

const DESKTOP_TABS = [
  { to: '/', label: 'Unificado', end: true, icon: Trophy },
  { to: '/times-2v2', label: 'Times 2v2', end: false, icon: Users },
  { to: '/battlegroups', label: 'Battlegroups', end: false, icon: Shield },
  { to: '/boletim', label: 'Boletim Diário', end: false, icon: Newspaper },
  { to: '/modos', label: 'Modos & Facções', end: false, icon: Grid2x2 },
  { to: '/comparar', label: 'Comparar', end: false, icon: Swords },
  { to: '/metodologia', label: 'Metodologia', end: false, icon: BookOpen },
] as const;

const MORE_PATHS = ['/modos', '/comparar', '/metodologia', '/tracker', '/radar'];

function SourceBadge() {
  const { source, isRefreshing, refresh, data } = usePortalData();
  const label =
    source === 'live'
      ? 'Ao vivo'
      : source === 'mixed'
        ? 'Parcial'
        : 'Snapshot local';
  const dotCls =
    source === 'live'
      ? 'bg-[#22C55E]'
      : source === 'mixed'
        ? 'bg-[#F5B82E]'
        : 'bg-[#94A3B8]';

  const updatedLabel = data?.unified.updatedAt
    ? formatDateTimeBrt(data.unified.updatedAt)
    : 'Sincronizando...';

  return (
    <div className="flex items-center gap-2">
      <div
        className="hidden items-center gap-2 rounded-lg border border-[#2C3240] bg-[#111318] px-2.5 py-1.5 text-xs text-[#BEB8AC] lg:inline-flex"
        title={`Fonte dos dados: ${label} • Última atualização do Ranking Unificado: ${updatedLabel}`}
      >
        <span className={`h-2 w-2 rounded-full ${dotCls}`} aria-hidden="true" />
        <span className="font-medium text-[#E5E7EB]">{label}</span>
        <span className="text-[#4B5563]">•</span>
        <span className="text-[#94A3B8]">{updatedLabel}</span>
      </div>
      <button
        type="button"
        id="btn-refresh-data"
        onClick={() => void refresh()}
        disabled={isRefreshing}
        title="Atualizar dados agora"
        aria-label="Atualizar dados agora"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#2C3240] bg-[#111318] text-[#CBD5E1] transition hover:border-[#F5B82E]/60 hover:text-[#FACC15] disabled:cursor-wait disabled:opacity-60"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#FACC15]' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

function PwaInstallDialog() {
  const { isInstallOpen, closeInstallDialog, canPromptInstall, triggerPwaInstall } =
    useDrawer();

  if (!isInstallOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeInstallDialog();
      }}
    >
      <div className="coh-panel animate-sheet-in w-full max-w-md overflow-hidden rounded-xl border-[#302C24]">
        <div className="coh-banner flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <VeteranoBadge size={20} />
            <h2
              id="pwa-install-title"
              className="coh-display text-base font-extrabold uppercase text-[#F5B82E]"
            >
              Instalar App (PWA)
            </h2>
          </div>
          <button
            type="button"
            onClick={closeInstallDialog}
            aria-label="Fechar janela de instalação"
            className="cursor-pointer rounded-md p-1 text-[#94A3B8] hover:bg-[#22262E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 text-sm text-[#CBD5E1]">
          <p>
            Adicione o <strong className="text-white">{SITE_TITLE}</strong> à tela inicial do
            seu celular ou computador para abrir em tela cheia e consultar o último snapshot
            mesmo offline.
          </p>

          {canPromptInstall ? (
            <button
              type="button"
              onClick={() => void triggerPwaInstall()}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#DAA520] bg-[#3A2D12] px-4 py-2.5 text-sm font-bold text-[#FACC15] transition hover:bg-[#4B3A18]"
            >
              <Download className="h-4 w-4" />
              Instalar agora neste dispositivo
            </button>
          ) : (
            <div className="space-y-2.5 rounded-lg border border-[#262B36] bg-[#14171E] p-3 text-xs">
              <div>
                <p className="font-bold text-[#F5B82E]">Android (Chrome / Edge)</p>
                <p className="mt-0.5 text-[#94A3B8]">
                  Toque no menu <strong>⋮</strong> do navegador e escolha{' '}
                  <strong>Adicionar à tela inicial</strong> ou <strong>Instalar app</strong>.
                </p>
              </div>
              <div className="border-t border-[#22262E] pt-2">
                <p className="font-bold text-[#F5B82E]">iPhone / iPad (Safari)</p>
                <p className="mt-0.5 text-[#94A3B8]">
                  Toque em <strong>Compartilhar</strong> e selecione{' '}
                  <strong>Adicionar à Tela de Início</strong>.
                </p>
              </div>
              <div className="border-t border-[#22262E] pt-2">
                <p className="font-bold text-[#F5B82E]">Desktop (Chrome / Edge)</p>
                <p className="mt-0.5 text-[#94A3B8]">
                  Clique no ícone de instalação na barra de endereços.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { openInstallDialog } = useDrawer();
  const { source, data } = usePortalData();
  if (!open) return null;

  const updated = data?.unified.updatedAt
    ? formatDateTimeBrt(data.unified.updatedAt)
    : '—';

  const items = [
    {
      to: '/modos',
      label: 'Modos & Facções',
      sub: 'Todas as 16 filas oficiais (1v1–4v4 × 4 facções)',
      icon: Grid2x2,
      soon: false,
    },
    {
      to: '/comparar',
      label: 'Comparador 1v1',
      sub: 'Duelo head-to-head entre dois veteranos',
      icon: Swords,
      soon: false,
    },
    {
      to: '/metodologia',
      label: 'Metodologia & Simulador',
      sub: 'Fórmula de Skill Points, Anti-Carry v4 e regras',
      icon: BookOpen,
      soon: false,
    },
    {
      to: '/tracker',
      label: 'Tracker de Partidas',
      sub: 'Histórico ao vivo da comunidade (v2)',
      icon: Activity,
      soon: true,
    },
    {
      to: '/radar',
      label: 'Radar de Lobby',
      sub: 'Monitor Steam + Relic em tempo real (v3)',
      icon: Radar,
      soon: true,
    },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-[1px] md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mais opções de navegação"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-in pb-safe w-full rounded-t-2xl border-t border-[#302C24] bg-[#14171E] shadow-2xl">
        <div className="coh-banner flex items-center justify-between rounded-t-2xl px-4 py-3">
          <div>
            <p className="coh-display text-sm font-extrabold uppercase text-[#F5B82E]">
              Mais opções
            </p>
            <p className="text-[11px] text-[#94A3B8]">
              {source === 'live' ? 'Ao vivo' : 'Snapshot local'} • {updated}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="cursor-pointer rounded-md p-1.5 text-[#94A3B8] hover:bg-[#22262E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1.5 p-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#262B36] bg-[#111318] px-3.5 py-2.5 transition hover:border-[#F5B82E]/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#302C24] bg-[#161411] text-[#F5B82E]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      {item.label}
                    </div>
                    <div className="truncate text-xs text-[#94A3B8]">{item.sub}</div>
                  </div>
                </div>
                {item.soon && (
                  <span className="shrink-0 rounded border border-dashed border-[#3F4758] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                    em breve
                  </span>
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onClose();
              openInstallDialog();
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-[#DAA520]/60 bg-[#231D12] px-3.5 py-2.5 text-left transition hover:bg-[#2E2617]"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DAA520]/60 bg-[#3A2D12] text-[#FACC15]">
              <Download className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#FACC15]">Instalar App</div>
              <div className="text-xs text-[#BEB8AC]">
                Adicionar à tela inicial (PWA offline)
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { openSearch, openInstallDialog, canPromptInstall } = useDrawer();
  const { data } = usePortalData();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const isMoreActive = MORE_PATHS.some((p) => location.pathname.startsWith(p));

  const mobileSubtitle = data?.unified.updatedAt
    ? `Sync ${formatDateTimeBrt(data.unified.updatedAt).replace(' BRT', '')}`
    : 'Portal dos Veteranos';

  return (
    <div className="flex min-h-dvh flex-col bg-[#0F1115] text-[#F3F4F6]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#F5B82E] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-[#0F1115]"
      >
        Pular para o conteúdo principal
      </a>

      {/* DESKTOP TOPBAR TÁTICA (opção A aprovada) */}
      <header className="coh-banner sticky top-0 z-30 hidden md:block">
        <div className="mx-auto max-w-[1280px] px-4 pt-3 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="group flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#F5B82E]/70 bg-[#231D12] p-1.5 transition group-hover:border-[#FACC15]">
                <VeteranoBadge size={26} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="coh-display text-xl font-extrabold tracking-wide text-[#F5B82E] uppercase">
                    {SITE_TITLE}
                  </span>
                  <span className="rounded border border-[#1E5635] bg-[#143020] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#86EFAC]">
                    BR
                  </span>
                </div>
                <p className="text-xs text-[#BEB8AC]">{SITE_TAGLINE}</p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <SourceBadge />
              <button
                type="button"
                id="btn-global-search-desktop"
                onClick={openSearch}
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-[#2C3240] bg-[#111318] px-3 text-xs text-[#CBD5E1] transition hover:border-[#F5B82E]/70 hover:text-white"
              >
                <Search className="h-3.5 w-3.5 text-[#F5B82E]" aria-hidden="true" />
                <span>Buscar</span>
                <kbd className="rounded border border-[#323846] bg-[#181B22] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                  Ctrl+K
                </kbd>
              </button>
              {canPromptInstall && (
                <button
                  type="button"
                  onClick={openInstallDialog}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DAA520]/70 bg-[#3A2D12] px-2.5 text-xs font-bold text-[#FACC15] transition hover:bg-[#4B3A18]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>App</span>
                </button>
              )}
            </div>
          </div>

          <nav
            aria-label="Navegação principal"
            className="coh-scroll mt-3 flex items-center gap-1 overflow-x-auto whitespace-nowrap"
          >
            {DESKTOP_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? 'border-[#F5B82E] bg-[#F5B82E]/8 text-[#FACC15]'
                        : 'border-transparent text-[#CBD5E1] hover:border-[#4B5563] hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}

            <div className="ml-auto flex shrink-0 items-center gap-1.5 pb-1.5 pl-4">
              <NavLink
                to="/tracker"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-md border border-dashed px-2.5 py-1 text-xs transition ${
                    isActive
                      ? 'border-[#F5B82E]/70 bg-[#231D12] text-[#FACC15]'
                      : 'border-[#334155] text-[#94A3B8] hover:border-[#475569] hover:text-[#CBD5E1]'
                  }`
                }
              >
                <span>Tracker</span>
                <span className="text-[11px] opacity-75">· em breve</span>
              </NavLink>
              <NavLink
                to="/radar"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-md border border-dashed px-2.5 py-1 text-xs transition ${
                    isActive
                      ? 'border-[#F5B82E]/70 bg-[#231D12] text-[#FACC15]'
                      : 'border-[#334155] text-[#94A3B8] hover:border-[#475569] hover:text-[#CBD5E1]'
                  }`
                }
              >
                <span>Radar Lobby</span>
                <span className="text-[11px] opacity-75">· em breve</span>
              </NavLink>
            </div>
          </nav>
        </div>
      </header>

      {/* MOBILE HEADER COMPACTO */}
      <header className="coh-banner sticky top-0 z-30 flex items-center justify-between gap-2 px-3.5 py-2.5 md:hidden">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#F5B82E]/70 bg-[#231D12] p-1">
            <VeteranoBadge size={20} />
          </span>
          <div className="min-w-0">
            <div className="coh-display truncate text-base font-extrabold leading-tight text-[#F5B82E] uppercase">
              {SITE_TITLE}
            </div>
            <div className="truncate text-[11px] leading-tight text-[#BEB8AC]">
              {mobileSubtitle}
            </div>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            id="btn-global-search-mobile"
            onClick={openSearch}
            aria-label="Abrir busca global"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#2C3240] bg-[#111318] text-[#F5B82E]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
          <SourceBadge />
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1280px] flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-10"
      >
        {children}
      </main>

      {/* RODAPÉ */}
      <footer className="hidden border-t border-[#22262E] bg-[#0C0E12] py-5 text-xs text-[#94A3B8] md:block">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-6">
          <div className="flex items-center gap-2">
            <VeteranoBadge size={16} />
            <span className="font-semibold text-[#E5E7EB]">{SITE_TITLE}</span>
            <span>•</span>
            <span>Dados oficiais Relic API + COH3 Stats Open Data • Somente contas principais (v1)</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={openInstallDialog}
              className="inline-flex cursor-pointer items-center gap-1 text-[#CBD5E1] transition hover:text-[#FACC15]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Instalar PWA
            </button>
            <a
              href={SOURCE_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#CBD5E1] transition hover:text-[#FACC15]"
            >
              coh3-br-ranking
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* MOBILE BOTTOM TAB BAR (5 slots fixos estilo App) */}
      <nav
        aria-label="Navegação inferior"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#302C24] bg-[#161411]/95 backdrop-blur-md md:hidden"
      >
        {[
          { to: '/', label: 'Unificado', end: true, icon: Trophy },
          { to: '/times-2v2', label: '2v2', end: false, icon: Users },
          { to: '/battlegroups', label: 'BGs', end: false, icon: Shield },
          { to: '/boletim', label: 'Boletim', end: false, icon: Newspaper },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 border-t-2 py-2 text-[11px] font-medium transition ${
                  isActive
                    ? 'border-[#F5B82E] font-bold text-[#FACC15]'
                    : 'border-transparent text-[#94A3B8]'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          id="btn-mobile-more"
          onClick={() => setMoreOpen(true)}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 border-t-2 py-2 text-[11px] font-medium transition ${
            isMoreActive || moreOpen
              ? 'border-[#F5B82E] font-bold text-[#FACC15]'
              : 'border-transparent text-[#94A3B8]'
          }`}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>Mais</span>
        </button>
      </nav>

      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <PwaInstallDialog />
    </div>
  );
}
