# CoH3 Brasil • Veteranos — Portal Público (`coh3-br-hub`)

Portal web aberto (e PWA instalável) com o **Ranking Unificado dos Veteranos de Company of Heroes 3 Brasil** e suas variações, desenvolvido para consulta fora do webhook do Discord.

---

## O que está incluído na v1

- **Ranking Unificado (`/`):** Pódio Top 3, KPIs de atividade, busca instantânea, alternância entre pontuação oficial **Anti-Carry v4** e **Bruto**, zona de inativos em vinho, ordenação clicável e links compartilháveis com filtros na URL. Nesta v1 apenas **contas principais** são exibidas e contabilizadas.
- **Times Arranjados 2v2 (`/times-2v2`):** Top duplas brasileiras ativas (≤ 30 dias, mín. 10 jogos), média simples Eixo + Aliados com pílulas por lado e destaque para duplas com Veterano.
- **Campeões por Battlegroup (`/battlegroups`):** 28 Battlegroups Automatch (1v1–4v4) com ícones oficiais, quadro de títulos, trocas de cinturão da semana, alternância Tabela/Cards e modal Top 3 com métricas avançadas.
- **Boletim Diário + Jogo do Dia (`/boletim`):** KPIs do dia anterior (BRT), prêmios (`MVP`, `Maratonista`, `Máquina de Dano`, `Dupla Quente`, `Clássico BR`), card hero do **Jogo do Dia** com critérios de epicidade e links diretos para `COH3 Stats` e `cohdb`.
- **Modos & Facções (`/modos`):** consulta completa das **16 filas oficiais** (`1v1`, `2v2`, `3v3`, `4v4` × `USF`, `UKF`, `Wehrmacht`, `DAK`), com rank global e regional.
- **Perfil do Jogador (`/jogador/:id` + Drawer):** avatar Steam real, bandeira (`BR EXT` quando no exterior), decomposição visual de Skill Points, matriz 4×4 completa, cinturões BG, duplas 2v2 e botões **Fixar Meu Perfil** / **Favoritar** (`localStorage`).
- **Comparador 1v1 (`/comparar`):** duelo head-to-head entre dois veteranos com barras comparativas e matriz por facção.
- **Metodologia & Simulador (`/metodologia`):** explicação da fórmula, Anti-Carry v4, horários BRT e simulador em tempo real com posição estimada.
- **Busca Global (`Ctrl+K`):** pesquisa rápida entre jogadores, duplas 2v2 e Battlegroups.
- **Abas futuras (`/tracker` e `/radar`):** visíveis com selo `em breve` para as fases v2 (`coh3-br-tracker`) e v3 (`coh3-br-lobby-radar`).

---

## Fonte de dados (zero backend próprio)

Em execução no navegador, o portal consulta os JSONs publicados diretamente na branch `main` de [`nigosky/coh3-br-ranking`](https://github.com/nigosky/coh3-br-ranking) (via `VITE_DATA_BASE_URL`), grava cache *stale-while-revalidate* no `localStorage` + Service Worker e faz **fallback automático** para o snapshot embutido em `public/data/`.

Para atualizar o snapshot local embutido a partir de um checkout irmão de `coh3-br-ranking`:

```bash
for f in ranking_unificado_br.json times_arranjados_2v2_br.json campeoes_battlegroups_br.json boletim_diario_br.json jogadores_br_steam.json avatars_br.json; do
  cp "../coh3-br-ranking/$f" "./public/data/$f"
done
```

---

## Desenvolvimento local

Pré-requisitos: **Node.js 20+** (testado em Node 22) e `npm`.

```bash
npm install
cp .env.example .env.local   # opcional (já usa raw.githubusercontent.com por padrão)
npm run dev
```

Scripts disponíveis:

```bash
npm run typecheck   # tsc strict (app + node configs)
npm run lint        # ESLint 9
npm test            # Vitest (filtros, fórmula Skill Points e sanitização)
npm run build       # Build de produção em dist/ + manifest/SW PWA
npm run preview     # Preview local em http://127.0.0.1:4173
```

---

## Deploy na Vercel ou Cloudflare Pages

### Vercel
O arquivo [`vercel.json`](./vercel.json) já configura rewrites de SPA para `/index.html`, Content Security Policy estrita e cache headers para `/assets/*` e `/data/*`.
1. Importe `nigosky/coh3-br-hub` na Vercel (Framework Preset: **Vite**).
2. *(Opcional)* Defina `VITE_DATA_BASE_URL` se quiser apontar para outro fork/CDN (ex.: jsDelivr).
3. Clique em **Deploy**.

### Cloudflare Pages
Os arquivos [`public/_redirects`](./public/_redirects) e [`public/_headers`](./public/_headers) já configuram fallback SPA e os mesmos headers de segurança/cache.
1. Conecte `nigosky/coh3-br-hub` no Cloudflare Pages.
2. **Build command:** `npm run build` • **Build output directory:** `dist`.
3. Publique.

---

## Evolução futura para App Android / iOS (Capacitor)

O projeto é uma SPA 100% estática (`dist/`), já pronta para PWA e empacotamento nativo sem dependência de servidor:

```bash
npm install @capacitor/core @capacitor/cli
npx cap init "CoH3 Brasil Veteranos" "br.coh3.veteranos" --web-dir dist
npm run build
npx cap add android   # ou ios
npx cap sync
npx cap open android
```
