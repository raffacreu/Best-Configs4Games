# Milestone — Beta 1.2 (Ollama optional + FPS estimate)

**Goal:** Optional CPU-first Ollama interpreter, honest FPS estimate bands, and PoE2/RDR2 showcase packs — without requiring GPU LLM.

## In scope

- [x] Detect/report Ollama install type on Nero (native vs Docker)
- [x] Wire optional Ollama interpreter; CPU-first (`OLLAMA_NUM_GPU=0`)
- [x] Evaluate quality/latency; retest ~1GB GPU offload if CPU is weak
- [x] FPS estimate labeled “Estimativa (não medido)”
- [x] PoE2 + RDR2 knowledge packs / search / catalog examples
- [x] ADR 0005 + todo/milestone/AGENTS
- [x] Same PR branch + retest at :3001

## Definition of done

1. `npm test` / `npm run build` pass
2. Without Ollama/Groq, structured path still recommends
3. With Ollama enabled, interpreter may be `ollama-local` and falls back cleanly
4. UI shows estimate band for PoE2 / RDR2 / Cyberpunk
