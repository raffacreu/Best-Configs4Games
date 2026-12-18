# Best Configs4Games

App (beta) que recomenda **configurações gráficas de jogos** a partir do hardware detectado e do jogo que você pesquisar pelo nome.

Foco: **CachyOS / Linux**, com **app desktop** também para **Windows**. Interface em **português (pt-BR)**.

> Não é um chatbot de IA. É uma bancada de FPS: busca o jogo, lê o contexto da máquina e sugere settings com fontes públicas — sem inventar flags ou ganhos milagrosos.

## O que o app faz

1. **Sonda o hardware** — Linux (profundo): distro, CPU, GPU/VRAM, driver, resolução, Hz, Vulkan, MangoHud. Windows: best-effort via PowerShell/CIM (+ `nvidia-smi` se existir). Sem colar neofetch e sem PII.
2. **Você digita o nome do jogo** (catálogo interno + Steam Store público). Favoritos ficam no `localStorage`.
3. **Recomenda settings** em três modos, com fontes públicas + cache e interpretador leve (CPU):
   - **Desempenho** — mirar um FPS alvo
   - **Máximo sem perder** — beleza alta tentando segurar a meta (120 / 100 / 60 Hz)
   - **Máximo gráfico** — teto visual, FPS é consequência
4. Mostra **estimativa de FPS** rotulada como *não medida* (potencial vs limitadores do menu).
5. Em títulos com menu verificado (ex.: PoE 2, RDR2), usa **nomes reais do menu gráfico** e upscaler coerente (RTX → DLSS Super Resolution quando o título suporte — sem inventar Frame Gen / DLSS 4.x).
6. **Inicialização no Steam** para qualquer jogo pesquisado (não só packs): AppID → ProtonDB + caminho Proton/nativo/desconhecido; campo de Launch Options **vazio por padrão**; opções selecionáveis/copiáveis (ex. `PROTON_LOG=1 %command%`, MangoHud se detectado, argv só com fonte oficial).

Ollama local e Groq são **opcionais**. Sem eles o interpretador estruturado + packs bastam. GPUs com menos de 8 GB de VRAM continuam suportadas.

---

## Instalar o app desktop (beta)

O desktop é um shell **Electron** que sobe o servidor Next.js localmente e abre uma janela nativa (não depende do browser).

Baixe no Release **[v0.1.0-beta.2](https://github.com/raffacreu/Best-Configs4Games/releases/tag/v0.1.0-beta.2)** (notas detalhadas de cada arquivo estão na página do Release e em [`docs/release-notes/v0.1.0-beta.2.md`](docs/release-notes/v0.1.0-beta.2.md)).

> No GitHub, espaços no nome viram pontos (`Best.Configs4Games-…`). Builds locais podem usar espaços.

### Qual arquivo baixar?

| Arquivo (Release) | O que é |
| --- | --- |
| `…-setup-x64.exe` | **Windows instalador (NSIS)** — instala e cria atalhos |
| `…-portable-x64.exe` | **Windows portable** — roda sem instalar |
| `…-linux-x64.AppImage` | **Linux AppImage** — um executável para qualquer distro x86_64 |
| `…-linux-x64.deb` | **Debian/Ubuntu** — `sudo apt install ./….deb` |
| `…-linux-x64.rpm` | **Fedora/RHEL** — `sudo dnf install ./….rpm` |
| `…-aur-pkgbuild.zip` | **Arch/CachyOS** — PKGBUILD AUR-ready (`makepkg`) |
| `…-standalone.tar.gz` | **Node standalone** — servidor Next no browser (precisa Node 20+) |

Não há `.pkg.tar.zst` pré-compilado no Release: no Arch use AppImage ou o zip do PKGBUILD.

### Windows

1. Baixe o **setup** (instalador) ou o **portable**.
2. Se o SmartScreen avisar (binário ainda **não assinado** neste beta), escolha *Mais informações* → *Executar assim mesmo*.
3. Abra **Best Configs4Games**. A sonda Windows é best-effort; Ollama/Groq seguem as mesmas variáveis opcionais se você as definir no ambiente do usuário.

### Ubuntu / Debian (`.deb`)

```bash
sudo apt install ./Best.Configs4Games-*-linux-x64.deb
best-configs4games
```

### Fedora / RHEL (`.rpm`)

```bash
sudo dnf install ./Best.Configs4Games-*-linux-x64.rpm
best-configs4games
```

### Arch / CachyOS

**AppImage (mais simples):**

```bash
chmod +x Best.Configs4Games-*-linux-x64.AppImage
./Best.Configs4Games-*-linux-x64.AppImage
```

**PKGBUILD** (zip no Release ou pasta `packaging/arch/` no repo):

```bash
unzip best-configs4games-v*-aur-pkgbuild.zip
# siga o PKGBUILD; o AppImage do Release é a fonte do pacote
makepkg -si
```

### AppImage (qualquer distro Linux x86_64)

```bash
chmod +x Best.Configs4Games-*-linux-x64.AppImage
./Best.Configs4Games-*-linux-x64.AppImage
```

### Ollama / Groq no desktop

Mesmas variáveis do servidor web. No Linux, exporte no shell ou num `.desktop` wrapper; no Windows, defina variáveis de ambiente do usuário antes de abrir o app:

| Variável | Efeito |
| --- | --- |
| `BCG_USE_OLLAMA=1` | Liga interpretador Ollama local (CPU-first) |
| `OLLAMA_MODEL` | Ex.: `qwen2.5:0.5b` |
| `OLLAMA_NUM_GPU=0` | Mantém VRAM para o jogo |
| `GROQ_API_KEY` | Interpretador remoto gratuito (Groq) |

---

## Como rodar (desenvolvimento)

```bash
git clone https://github.com/raffacreu/Best-Configs4Games.git
cd Best-Configs4Games
npm install
npm run dev
# http://localhost:3000
```

Desktop em desenvolvimento:

```bash
npm run build && npm run desktop     # janela + standalone embutido
# ou, com next already up:
npm run dev                          # terminal 1
npm run desktop:dev                  # terminal 2 → http://127.0.0.1:3000
```

### Variáveis opcionais

Copie `.env.example` → `.env.local` se quiser camadas extras (tabela acima).

### Testes e build

```bash
npm test              # motor de recomendação + Steam launch
npm run build         # produção Next.js (standalone)
npm start             # sobe o server de produção local
npm run release:pack  # tarball standalone em dist/
npm run desktop:pack  # instaladores Electron em dist/desktop/
```

## Release (standalone web / Node)

O build de produção usa `output: "standalone"` do Next.js: um Node server portátil (APIs de hardware/busca/recommend precisam de runtime — export estático puro não cobre o produto).

```bash
npm run release:pack
# Artefato: dist/best-configs4games-<versão>-standalone.tar.gz
```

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
| Desktop | Electron + Next standalone (Windows + Linux) |
| Busca | Nome → catálogo + Steam Store |
| Favoritos | `localStorage` (`bcg:favorites:v1`) |
| Hardware | Sonda Linux profunda; Windows best-effort; fallback demo |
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
- Instaladores Windows deste beta **não são code-signed**.
- Sonda Windows não cobre Hz/Vulkan com a mesma profundidade do Linux.

## Metodologia no repo

| Arquivo | Papel |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Regras do produto para agentes |
| [`milestone.md`](milestone.md) | Meta / DoD da milestone atual |
| [`todo.md`](todo.md) | Checklist de trabalho |
| [`docs/decisions/`](docs/decisions/) | ADRs (web-first → desktop Electron, hybrid recommend, Ollama, menus, Steam…) |
| [`packaging/arch/`](packaging/arch/) | PKGBUILD AUR-ready |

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
| `src/lib/hardware.ts` | Sonda Linux / Windows / demo |
| `desktop/` | Shell Electron + `electron-builder.yml` |
| `scripts/pack-desktop.sh` | Empacota instaladores desktop |
| `scripts/pack-release.sh` | Empacota o standalone Node |

## Licença

Privado / pessoal do autor do repositório, salvo indicação contrária.
