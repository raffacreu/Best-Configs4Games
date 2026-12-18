# Best Configs4Games

Web app (beta) que recomenda **configurações gráficas de jogos** a partir do hardware detectado e do jogo que você pesquisar pelo nome.

Foco: **CachyOS / Linux**. Windows está no desenho futuro (ver ADRs). Interface em **português (pt-BR)**.

> Não é um chatbot de IA. É uma bancada de FPS: busca o jogo, lê o contexto da máquina e sugere settings com fontes públicas — sem inventar flags ou ganhos milagrosos.

## O que o app faz

1. **Sonda o hardware** (Linux): distro, CPU, GPU/VRAM, driver, resolução, Hz, Vulkan, MangoHud — sem colar neofetch e sem PII.
2. **Você digita o nome do jogo** (catálogo interno + Steam Store público). Favoritos ficam no `localStorage`.
3. **Recomenda settings** em três modos, com fontes públicas + cache e interpretador leve (CPU):
   - **Desempenho** — mirar um FPS alvo
   - **Máximo sem perder** — beleza alta tentando segurar a meta (120 / 100 / 60 Hz)
   - **Máximo gráfico** — teto visual, FPS é consequência
4. Mostra **estimativa de FPS** rotulada como *não medida* (potencial vs limitadores do menu).
5. Em títulos com menu verificado (ex.: PoE 2, RDR2), usa **nomes reais do menu gráfico** e upscaler coerente (RTX → DLSS Super Resolution quando o título suporta — sem inventar Frame Gen / DLSS 4.x).
6. **Inicialização no Steam** para qualquer jogo pesquisado (não só packs): AppID → ProtonDB + caminho Proton/nativo/desconhecido; campo de Launch Options **vazio por padrão**; opções selecionáveis/copiáveis (ex. `PROTON_LOG=1 %command%`, MangoHud se detectado, argv só com fonte oficial).

Ollama local e Groq são **opcionais**. Sem eles o interpretador estruturado + packs bastam. GPUs com menos de 8 GB de VRAM continuam suportadas.

## Como rodar (desenvolvimento)

```bash
git clone https://github.com/raffacreu/Best-Configs4Games.git
cd Best-Configs4Games
npm install
npm run dev
# http://localhost:3000
```

Neste host de teste usamos `npm run dev -- -H 127.0.0.1 -p 3001`.

### Variáveis opcionais

Copie `.env.example` → `.env.local` se quiser camadas extras:

| Variável | Efeito |
| --- | --- |
| `BCG_USE_OLLAMA=1` | Liga interpretador Ollama local (CPU-first) |
| `OLLAMA_MODEL` | Ex.: `qwen2.5:0.5b` |
| `OLLAMA_NUM_GPU=0` | Mantém VRAM para o jogo (padrão recomendado) |
| `GROQ_API_KEY` | Interpretador remoto gratuito (Groq) |

Sem `.env.local`, o app funciona offline/demo com o caminho estruturado.

### Testes e build

```bash
npm test        # motor de recomendação + Steam launch
npm run build   # produção Next.js (standalone)
npm start       # sobe o server de produção local
npm run release:pack   # gera tarball standalone em dist/
```

## Release (standalone)

O build de produção usa `output: "standalone"` do Next.js: um Node server portátil (APIs de hardware/busca/recommend precisam de runtime — export estático puro não cobre o produto).

```bash
npm run release:pack
# Artefato: dist/best-configs4games-<versão>-standalone.tar.gz
```

Para instalar e rodar o artefato:

```bash
mkdir -p ~/bcg && tar -xzf best-configs4games-*-standalone.tar.gz -C ~/bcg
cd ~/bcg
PORT=3000 node server.js
# abra http://127.0.0.1:3000
```

Requer **Node.js 20+**. Não inclui Ollama; se quiser a camada opcional, rode Ollama no host e configure as variáveis de ambiente antes de `node server.js`.

## Funcionalidades (resumo)

| Área | Comportamento |
| --- | --- |
| Busca | Nome → catálogo + Steam Store |
| Favoritos | `localStorage` (`bcg:favorites:v1`) |
| Hardware | Sonda Linux + fallback demo |
| Menus | Packs verificados (PoE2/RDR2); demais via pack genérico + fontes |
| Steam | Seção universal; vazio por padrão; opções com fontes oficiais |
| FPS | Estimativa heurística, nunca vendida como medição |
| AI | Estruturado sempre; Ollama/Groq opcionais |

## Limites (importante)

- **Não aplica** settings no arquivo de config do jogo (ainda).
- **Não executa** comandos de Launch Options / relatos do ProtonDB.
- **Não inventa** flags comunitárias nem ganho de FPS.
- Estimativa de FPS é **heurística**, não benchmark.
- PoE 2 / RDR2 são **exemplos fortes de pack**, não o limite do produto — a busca e o Steam init valem para qualquer título com AppID confiável.
- Sonda profunda de Windows ainda não é o foco deste beta.

## Metodologia no repo

| Arquivo | Papel |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Regras do produto para agentes |
| [`milestone.md`](milestone.md) | Meta / DoD da milestone atual |
| [`todo.md`](todo.md) | Checklist de trabalho |
| [`docs/decisions/`](docs/decisions/) | ADRs (web-first, hybrid recommend, Ollama, menus, Steam…) |

Playbooks de UI/qualidade: [skills-rafael](https://github.com/raffacreu/skills-rafael) (referência externa — **não** copiados para este repo).

## Estrutura rápida

| Path | Função |
| --- | --- |
| `src/components/Studio.tsx` | UI (busca, favoritos, modos, Steam) |
| `src/lib/search.ts` | Busca catálogo + Steam |
| `src/lib/sources/` | Packs de conhecimento + cache |
| `src/lib/steam/` | ProtonDB, plataformas Steam, launch advice |
| `src/lib/ai/` | Interpretador, FPS, hold, upscaler, menus |
| `src/lib/recommend.ts` | Orquestra a recomendação |
| `src/lib/hardware.ts` | Sonda / demo |
| `scripts/pack-release.sh` | Empacota o standalone |

## Licença

Privado / pessoal do autor do repositório, salvo indicação contrária.
