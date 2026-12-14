# OvaCare AI — AI and safety architecture

OvaCare is designed so that a language model is never the only thing between a user and a safety-critical answer:
- Deterministic code handles safety screening, cycle statistics, guideline thresholds and lab-range comparisons.
- Language models handle explanation, conversation and document transcription, and only within guard rails.

```mermaid
flowchart TD
  U[User message<br/>EN · বাংলা · Banglish] --> R1{Layer 1: deterministic<br/>safety rules<br/>core/safety-core.js}
  R1 -- emergency / crisis --> E[999 screen or crisis-support screen<br/>no AI call, no quota]
  R1 -- clear --> C[Consent-scoped context builder<br/>only categories the user ticked]
  C --> K[Knowledge retrieval<br/>core/knowledge.js · cited snippets]
  K --> P[Prompt: rules + references + context]
  P --> G[Generation with failover<br/>Groq → Gemini, per-attempt timeouts]
  U --> T[Layer 2: AI triage<br/>message only, parallel]
  T -- emergency / crisis --> E
  G --> F[Output filters<br/>dose removal · invented-citation removal]
  F --> A[Answer + linked sources]
```

## Components

| Concern | Module | Deterministic? |
|---|---|---|
| Emergency and crisis screening (EN/BN/Banglish, negation, pregnancy context) | `core/safety-core.js` | Yes |
| Model-based triage (second layer) | `supabase/functions/api/lib/orchestrator.ts` → `triage()` | No (model) |
| Provider failover and attempt logging | `orchestrator.ts` → `generate()` | Yes (control flow) |
| Knowledge retrieval and citation checking | `core/knowledge.js` | Yes |
| PCOS / PMOS evidence profile: cycle statistics, guideline thresholds, lab trends, missing tests | `core/cycle-intelligence.js` | Yes |
| Dose and medicine-change filter on every AI output | `stripDosing()` in `core/safety-core.js` | Yes |
| Report transcription (Gemini → Groq vision → Groq text), patient verification before any value counts | `lib/extraction.ts`, `routes/extract.ts`, SQL `verify_report_version` | Model + deterministic gate |

The `core/` modules are plain ES modules with no dependencies. The browser, the Android bundle (via esbuild) and the Edge Function (via `scripts/sync-core.mjs`, checked in CI) all load **the same file**. Guest and signed-in users therefore get identical safety behaviour.

## Data minimisation

- The triage model sees only the current message.
- The Guide sees only the context categories the user explicitly ticked. Each one is checked against a stored consent.
- Verified lab values are sent as test name, value, unit and printed range, with no raw documents. Names, email and phone are never sent.
- The PCOS evidence profile runs entirely in the browser over the user's own rows.

## What is measured

See [`SAFETY_EVALUATION.md`](SAFETY_EVALUATION.md). Unit and end-to-end tests run in CI (`.github/workflows/live-frontend-qa.yml`).
