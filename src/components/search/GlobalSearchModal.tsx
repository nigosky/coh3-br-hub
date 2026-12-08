import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, Search, Shield, Users, X } from 'lucide-react';
import { usePortalData } from '../../context/DataContext';
import { useDrawer } from '../../context/DrawerContext';
import { BgIcon, CountryFlag, PlayerAvatar } from '../ui/Primitives';

type SearchResultItem =
  | {
      id: string;
      kind: 'player';
      profileId: number;
      title: string;
      subtitle: string;
      country: string;
      isExpat: boolean;
      isInactive: boolean;
      steamId?: string;
      badge: string;
    }
  | {
      id: string;
      kind: 'team';
      title: string;
      subtitle: string;
      badge: string;
      query: string;
    }
  | {
      id: string;
      kind: 'bg';
      title: string;
      subtitle: string;
      slug: string;
      badge: string;
      query: string;
    };

export function GlobalSearchModal() {
  const { isSearchOpen, closeSearch, openPlayerDrawer } = useDrawer();
  const { data, getAvatarUrl } = usePortalData();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isSearchOpen]);

  const results = useMemo<SearchResultItem[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();

    const players: SearchResultItem[] = data.unified.all
      .filter((p) => {
        if (!q) return true;
        return (
          p.alias.toLowerCase().includes(q) ||
          (p.current_alias ?? '').toLowerCase().includes(q) ||
          (p.original_alias ?? '').toLowerCase().includes(q) ||
          String(p.profile_id) === q
        );
      })
      .slice(0, q ? 8 : 6)
      .map((p) => ({
        id: `p-${p.profile_id}`,
        kind: 'player',
        profileId: p.profile_id,
        title: p.alias,
        subtitle: `#${p.displayRank} • ${p.isInactive ? 'Inativo' : 'Ativo'} • ${p.ratio}% WR • ${p.total.toLocaleString('pt-BR')} jogos`,
        country: p.country ?? 'br',
        isExpat: Boolean(p.is_expat),
        isInactive: p.isInactive,
        steamId: p.steam_id,
        badge: `${Math.round(p.skill_points)} SP`,
      }));

    const teams: SearchResultItem[] = data.teams.teams
      .filter((t) => {
        if (!q) return false;
        return t.players.some(
          (pl) =>
            pl.alias.toLowerCase().includes(q) ||
            (pl.current_alias ?? '').toLowerCase().includes(q),
        );
      })
      .slice(0, 5)
      .map((t) => {
        const names = t.players.map((pl) => pl.alias).join(' + ');
        return {
          id: `t-${t.pair_key}`,
          kind: 'team',
          title: names,
          subtitle: `Dupla 2v2 #${t.displayRank} • ${t.wins}V-${t.losses}D (${t.ratio}%)`,
          badge: `${Math.round(t.avg_elo)} ELO`,
          query: t.players[0]?.alias ?? names,
        };
      });

    const bgs: SearchResultItem[] = data.battlegroups.champions
      .filter((bg) => {
        if (!q) return false;
        return (
          bg.short_name.toLowerCase().includes(q) ||
          bg.bg_name.toLowerCase().includes(q) ||
          bg.faction_short.toLowerCase().includes(q) ||
          (bg.champion?.alias ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 6)
      .map((bg) => ({
        id: `bg-${bg.icon_slug}`,
        kind: 'bg',
        title: `${bg.faction_short} • ${bg.short_name}`,
        subtitle: bg.champion
          ? `Campeão: ${bg.champion.alias} (${bg.champion.score.toFixed(1)} pts)`
          : 'Sem campeão',
        slug: bg.icon_slug,
        badge: bg.belt_status === 'new' ? 'NOVO' : `${bg.streak_weeks}s`,
        query: bg.short_name,
      }));

    return [...players, ...teams, ...bgs];
  }, [data, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isSearchOpen) return null;

  const selectItem = (item: SearchResultItem) => {
    closeSearch();
    if (item.kind === 'player') {
      openPlayerDrawer(item.profileId);
    } else if (item.kind === 'team') {
      navigate(`/times-2v2?q=${encodeURIComponent(item.query)}`);
    } else {
      navigate(`/battlegroups?q=${encodeURIComponent(item.query)}`);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      selectItem(results[activeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-16 backdrop-blur-[2px] sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Busca global"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearch();
      }}
    >
      <div
        className="coh-panel animate-sheet-in w-full max-w-xl overflow-hidden rounded-xl border-[#302C24]"
        onKeyDown={onKeyDown}
      >
        <div className="coh-banner flex items-center gap-2.5 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#F5B82E]" aria-hidden="true" />
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar veterano, dupla 2v2 ou Battlegroup..."
            aria-label="Buscar veterano, dupla 2v2 ou Battlegroup"
            className="w-full bg-transparent text-sm text-white placeholder-[#64748B] outline-none"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Fechar busca"
            className="cursor-pointer rounded p-1 text-[#94A3B8] hover:bg-[#22262E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="coh-scroll max-h-[60vh] overflow-y-auto p-2" role="listbox">
          {!query.trim() && (
            <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Top Veteranos (digite para pesquisar duplas 2v2 e Battlegroups)
            </div>
          )}

          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[#94A3B8]">
              Nenhum resultado para <strong className="text-white">"{query}"</strong>.
            </div>
          ) : (
            results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectItem(item)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                    selected
                      ? 'bg-[#231D12] text-white ring-1 ring-[#DAA520]/60'
                      : 'text-[#E5E7EB] hover:bg-[#181B22]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.kind === 'player' ? (
                      <PlayerAvatar
                        alias={item.title}
                        avatarUrl={getAvatarUrl(item.profileId, item.steamId)}
                        isInactive={item.isInactive}
                        size="sm"
                      />
                    ) : item.kind === 'team' ? (
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#302C24] bg-[#161411] text-[#F5B82E]">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : (
                      <BgIcon slug={item.slug} name={item.title} size="sm" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-white">
                          {item.title}
                        </span>
                        {item.kind === 'player' && (
                          <CountryFlag code={item.country} isExpat={item.isExpat} />
                        )}
                      </div>
                      <div className="truncate text-xs text-[#94A3B8]">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="coh-display rounded border border-[#302C24] bg-[#161411] px-2 py-0.5 text-xs font-bold text-[#FACC15]">
                      {item.badge}
                    </span>
                    {selected && (
                      <CornerDownLeft className="h-3.5 w-3.5 text-[#F5B82E]" aria-hidden="true" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#22262E] bg-[#0F1115] px-4 py-2 text-[11px] text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span>↑↓ navegar</span>
            <span>↵ abrir</span>
            <span>Esc fechar</span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Shield className="h-3 w-3 text-[#F5B82E]" aria-hidden="true" />
            Contas principais
          </span>
        </div>
      </div>
    </div>
  );
}
