# Best Configs4Games

Recomenda **gráficos de jogos** a partir do seu hardware e da biblioteca instalada.

**Beta web** (CachyOS/Linux first). Desktop Windows+Linux fica para depois — ver [`docs/decisions/0001-web-first.md`](docs/decisions/0001-web-first.md).

## O que faz

1. Detecta hardware (CPU/GPU/RAM/refresh) — sonda Linux com fallback demo
2. Descobre jogos (pastas Steam) — com biblioteca demo no sandbox
3. Recomenda settings em três modos:
   - **Desempenho** — atingir um FPS alvo
   - **Máximo sem perder** — beleza alta segurando 120 / 100 / 60 Hz
   - **Máximo gráfico** — beleza no teto

Perfil detalhado de referência: **Cyberpunk 2077**.

## Rodar local

```bash
npm install
npm run dev
# abra http://localhost:3000
```

```bash
npm test        # motor de recomendação
npm run build   # produção
npm start
```

## Estrutura

| Path | Função |
| --- | --- |
| `src/components/Studio.tsx` | UI principal |
| `src/lib/hardware.ts` | Sonda / demo de hardware |
| `src/lib/games.ts` | Catálogo + discovery |
| `src/lib/recommend.ts` | Motor dos 3 modos |
| `docs/decisions/` | ADRs |
| `AGENTS.md` / `milestone.md` / `todo.md` | Vibecode / agente |

## Skills

Playbooks de UI/qualidade: [skills-rafael](https://github.com/raffacreu/skills-rafael) (não versionados neste repo).

## Licença

Privado / pessoal do autor do repositório, salvo indicação contrária.
