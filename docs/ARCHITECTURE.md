# System Architecture & User Flow

## 1. High-level architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                           SiagaAI React PWA (Vite)                           │
│  pages/ ─ features/ ─ components/ui (shadcn-style, Radix) ─ MapLibre ─ Charts│
│  TanStack Query (cache, retry, offline-first) · Zustand (persist, privacy)   │
│  Service Worker (Workbox): app shell, basemap cache, live data NetworkFirst  │
└───────┬───────────────────────────┬───────────────────────────┬──────────────┘
        │ direct (CORS)             │ /api/* (Edge)             │ supabase-js
        ▼                           ▼                           ▼
 BMKG adm4 forecast         hotspots → NASA FIRMS        Auth · Postgres (RLS)
 BMKG TEWS earthquakes      alerts   → BMKG Nowcast RSS  Storage · Realtime
 Open-Meteo / CAMS / GloFAS ai       → Gemini│Groq│OpenRouter
 Nominatim / Open-Meteo Geo health
```

## 2. Data → risk → AI flow

```text
services/weather   ─┐
services/hazards   ─┼─► features/risk/engine/signals.ts   (normalisation & proximity, wind direction, province point-in-polygon)
services/geo       ─┘            │
                                 ▼
                     hazards.ts (4 hazard scores, weight redistribution, confidence)
                                 │
                     assess.ts (location composite) ── exposure.ts (personal modifiers)
                                 │                         │
                     timing.ts (hourly index)     family.ts (risk per member)
                                 │
                     services/ai/context.ts  →  AiContext (privacy-minimal JSON + guidance)
                                 │
                     services/ai/client.ts   →  /api/ai (LLM)  ⟶  validateOutput()
                                 └──────────────► local-reasoner.ts (deterministic fallback)
```

## 3. Resilience strategy (graceful degradation)

| Failure | Behaviour |
|---|---|
| BMKG adm4 missing / failing | Open-Meteo is used, and the source attribution changes |
| Open-Meteo fails, BMKG succeeds | The hourly series is derived from BMKG's 3-hour slots |
| FIRMS proxy fails | A bundled snapshot of real FIRMS data is shown, labelled **Snapshot** + retrieval time |
| BMKG Nowcast fails | The warning factor becomes "unavailable", its weight is redistributed, and an error banner appears in the Alert Center |
| CAMS / GloFAS fails | The indicator becomes "unavailable" and confidence drops |
| LLM has no key / errors / returns an invalid schema | The Local Reasoner takes over and the reason is displayed |
| Offline | Cached data is labelled "Offline"; the action plan & go-bag remain available |
| WebGL unavailable | A friendly message is shown, while risk data stays available on the dashboard |

## 4. User flow

```text
Landing ──► "Check My Location" (GPS, permission) ──► Dashboard
   │                 └─ denied → search a city manually / Explore regions
   └──► "Explore Siaga Map" ──► click a province ──► Regional summary ──► Explain with AI
                                                                     └──► Analyse the capital city
Dashboard ──► Hazard card ──► My Risk (factors & weights, edit profile)
          ──► "What does it mean for me?" ──► Personal impact (AI) ──► Action Plan (AI, checklist, offline)
          ──► Ask Ara (contextual assistant)
          ──► Family ──► Family plan (AI) / Family Circle (invite code, live map, SOS)
          ──► Community (login) ──► Report ("Unverified") ──► ≥ 3 confirmations ──► Verified ──► Points & Leaderboard
          ──► Alert Center (BMKG + indicative)
```

## 5. Responsive navigation

| Device | Pattern |
|---|---|
| Desktop ≥ 1200 px | 260 px sidebar, multi-column dashboard, province panel beside the map |
| Tablet 768–1199 px | Sidebar collapses automatically (icons + tooltips) and can be expanded |
| Mobile < 768 px | Bottom navigation (Home, Map, Family, Action, Profile), single-column cards, province panel as a *bottom sheet*, touch targets ≥ 44 px |
