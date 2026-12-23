# SiagaAI — AI Integration Design

This folder holds the **shared AI contracts** used by the frontend, the serverless gateway (Vercel Edge), and the Supabase Edge Function. The contracts have no dependencies.

| File           | Contents                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `contracts.ts` | List of AI tasks, context shape (`AiContext`), output schema per task, request & output validators     |
| `prompts.ts`   | System prompt (anti-fabrication rules), per-task instructions + JSON schemas, message builder          |

## Principle: _Algorithm calculates. AI communicates._

The LLM is **never** asked to assess risk. The Siaga Risk Engine computes every number from real data; the AI then receives a **structured JSON context** and only explains, personalises the language, and drafts recommendations.

```text
Data (BMKG, FIRMS, CAMS, GloFAS) → Siaga Risk Engine → AiContext (JSON)
      → Gateway (/api/ai) → LLM (Gemini → Groq → OpenRouter) → schema validation → UI
      ↘ failure / no key / offline → SiagaAI Local Reasoner (deterministic)
```

## AI tasks

| Task          | Used in                                | Output                                                             |
| ------------- | -------------------------------------- | ------------------------------------------------------------------ |
| `brief`       | Dashboard: SiagaAI Brief               | headline, summary, keyPoints[3], nextAction                        |
| `impact`      | My Risk: "What does it mean for me?"   | headline, summary, impacts[] per hazard, timing, watchFor[]        |
| `action-plan` | Action Plan                            | title, summary, rightNow[], nextHours[], ifWorsens[], officialNote |
| `family-plan` | Family                                 | summary, members[] (advice per member), household[], ifWorsens[]   |
| `region`      | Siaga Map: province panel              | headline, summary, outlook                                         |
| `assistant`   | Ask Ara                                | answer (light markdown), followUps[]                               |

## Guardrails

1. **Anti-fabrication**: every number must come from the context. Stating a different score is forbidden.
2. **Terminology**: "hotspot / thermal detection", **not** "confirmed fire".
3. **Not an authority**: point users to BMKG/BNPB/BPBD and the 112 emergency number. No specific medical advice.
4. **Data-mode transparency**: simulations and snapshots must be mentioned.
5. **Grounding**: the context includes `guidance`, up to 12 relevant preparedness actions from a curated library (`frontend/src/data/preparedness.ts`), selected by hazard level & profile.
6. **Structured output**: JSON output (`responseMimeType` / `response_format`) is validated by `validateOutput()`. Answers that fail validation are discarded and the next provider is tried.
7. **Gateway security**:
   - request validation (`validateRequest`);
   - payload ≤ 32 KB;
   - rate limit of 24 requests/minute/IP;
   - HTML & `javascript:` link sanitising on output;
   - API keys stored only on the server.
8. **Privacy**: coordinates are rounded to ±1 km. No names, emails, or medical data.

## Providers (free tiers)

| Provider         | Variable             | Default model (then fallback candidates)                                |
| ---------------- | -------------------- | ----------------------------------------------------------------------- |
| Google Gemini    | `GEMINI_API_KEY`     | `gemini-3.5-flash` → `gemini-flash-latest` → `gemini-3.5-flash-lite`    |
| Groq             | `GROQ_API_KEY`       | `openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b`       |
| OpenRouter       | `OPENROUTER_API_KEY` | `meta-llama/llama-3.3-70b-instruct:free` → `openrouter/free`            |
| _Local Reasoner_ | —                    | `rules-v1`, runs in the browser and offline                             |

The optional `*_MODEL` variables are always tried first. Models that a provider has retired (HTTP 404) or that are overloaded (429/503) are skipped automatically in favour of the next candidate. All attempts share a single 22-second deadline (the Vercel Edge limit is 25 seconds), with at most 13 seconds per attempt. If a provider has not answered within 6 seconds, the next one starts in parallel; the first valid answer wins and the others are cancelled, so a slow Gemini does not hold up the user.

Every response shows the name of its provider. When a fallback mode is used, the reason is shown too, for example that the LLM key has not been configured.

## Evaluation

Automated tests live in `backend/core/core.test.ts` (request/schema validators, JSON extraction, rate limiting, system prompt contents).

Manual test rubric for every prompt:

- numbers match the context;
- different personas produce different advice;
- hotspots are not called "fires";
- simulated scenarios are mentioned;
- official authorities are referenced.
