# Best Configs4Games

Recomenda **gráficos de jogos** a partir do seu hardware e do nome do jogo que você digitar.

**Beta web** (CachyOS/Linux first). Desktop Windows+Linux fica para depois — ver [`docs/decisions/0001-web-first.md`](docs/decisions/0001-web-first.md).

## O que faz

1. Detecta hardware (CPU/GPU/RAM/refresh) — sonda Linux com fallback demo
2. **Busca o jogo pelo nome** (catálogo + Steam Store público) — favoritos no `localStorage`
3. Recomenda settings em três modos, com **fontes públicas + cache** e interpretador leve:
   - **Desempenho** — atingir um FPS alvo
   - **Máximo sem perder** — beleza alta segurando 120 / 100 / 60 Hz
   - **Máximo gráfico** — beleza no teto

Ollama local é **opcional** (CPU-first, `OLLAMA_NUM_GPU=0`) — ver ADR 0005. Sem Ollama/Groq o interpretador estruturado + packs bastam. GPUs &lt;8 GB VRAM continuam suportadas. Packs de showcase: **Path of Exile 2**, **Red Dead Redemption 2**, Cyberpunk.

## Rodar local

```bash
npm install
npm run dev
# abra http://localhost:3000
# (neste host de teste: http://127.0.0.1:3001)
```

Opcional — `.env.local` (ver `.env.example`):

```bash
cp .env.example .env.local
# BCG_USE_OLLAMA=1 + OLLAMA_MODEL=qwen2.5:0.5b + OLLAMA_NUM_GPU=0
# e/ou GROQ_API_KEY=...
```

Sem isso, o app usa só o interpretador estruturado + cache (offline/demo ok).

```bash
npm test        # motor de recomendação
npm run build   # produção
npm start
```

## Estrutura

| Path | Função |
| --- | --- |
| `src/components/Studio.tsx` | UI principal (busca + favoritos + modos) |
| `src/lib/search.ts` | Busca catálogo + Steam |
| `src/lib/sources/` | Packs de conhecimento público + cache |
| `src/lib/ai/interpret.ts` | Interpretador leve (CPU / Groq opcional) |
| `src/lib/recommend.ts` | Orquestra hybrid recommend |
| `src/lib/favorites.ts` | Favoritos localStorage |
| `src/lib/hardware.ts` | Sonda / demo de hardware |
| `docs/decisions/` | ADRs |
| `AGENTS.md` / `milestone.md` / `todo.md` | Vibecode / agente |

## Skills

Playbooks de UI/qualidade: [skills-rafael](https://github.com/raffacreu/skills-rafael) (não versionados neste repo).

## Licença

Privado / pessoal do autor do repositório, salvo indicação contrária.
