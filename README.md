<div align="center">

<img src="images/SiagaAI-Logo.png" alt="SiagaAI logo" width="112" />

# SiagaAI

### AI-Powered Personal Disaster Intelligence for Indonesia

**Know the Risk. Understand the Impact. Take Action.**

**🇬🇧 English** · [🇮🇩 Bahasa Indonesia](README.id.md)

Submission for the **UNDP Youth AI4SDGs Impact Challenge 2027**<br>
**Skill Our Future: AI4SDGs Lab Indonesia 2026** · Group 33
Innovation topic **Climate Adaptation & Resilience** · **SDG 13** Climate Action

![SDG 13](https://img.shields.io/badge/SDG-13_Climate_Action-3F7E44)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-396CB2?logo=maplibre&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_+_RLS-3FCF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini_·_Groq-8E75B2?logo=googlegemini&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline--ready-5A0FC8?logo=pwa&logoColor=white)
![Tests](https://img.shields.io/badge/tests-52_passing-2EA44F)

**[🌐 Live demo](https://siagaai.stynw.com)** · **[🇺🇳 AI4SDGs Lab 2026](#-ai4sdgs-lab-2026)** · **[🎬 Demo walkthrough](#-demo-walkthrough)** · **[📐 Methodology](docs/METHODOLOGY.md)** · **[🏗️ Architecture](docs/ARCHITECTURE.md)**

</div>

> The app is fully bilingual (ID/EN). To open it directly in English, use [siagaai.stynw.com/?lang=en](https://siagaai.stynw.com/?lang=en).

---

## Overview

**SiagaAI** is a Progressive Web App that turns Indonesia's official hazard data (BMKG, NASA FIRMS, Copernicus CAMS & GloFAS) into **personal risk that is easy to understand and concrete steps people can take right away**, based on each user's location, occupation, transport, and family.

> Typical information systems answer *"What is happening?"*. SiagaAI goes on to answer *"What does it mean for me?"* and *"What should I do now?"*.

**Try it live:** [siagaai.stynw.com](https://siagaai.stynw.com) (no login, installable as an app)

Core principle: **Algorithm calculates. AI communicates.** Risk scores come from a transparent, deterministic, unit-tested algorithm; AI only explains them and drafts action plans, and **never makes up numbers**.

## Table of contents

1. [AI4SDGs Lab 2026](#-ai4sdgs-lab-2026) · 2. [Problem](#-problem) · 3. [Solution](#-solution) · 4. [What sets it apart](#-what-sets-it-apart) · 5. [Features](#-features) · 6. [Screens](#-screens) · 7. [Demo walkthrough](#-demo-walkthrough)
8. [Architecture](#-architecture) · 9. [Siaga Risk Engine](#-siaga-risk-engine) · 10. [AI integration](#-ai-integration) · 11. [Tech stack](#-tech-stack) · 12. [Data sources](#-data-sources)
13. [Run locally](#-run-locally) · 14. [Deployment](#-deployment) · 15. [Repository layout](#-repository-layout) · 16. [Quality & testing](#-quality--testing)
17. [Privacy & security](#-privacy--security) · 18. [Limitations](#-limitations) · 19. [Pilot plan & sustainability](#-pilot-plan--sustainability) · 20. [Impact & SDGs](#-impact--sdgs)
21. [Credits](#-credits--ai-disclosure) · 22. [Team](#-team)

---

## 🇺🇳 AI4SDGs Lab 2026

SiagaAI is the innovation proposal of **Group 33** in **Skill Our Future: AI4SDGs Lab Indonesia 2026**, an AI skills programme for young people in support of the SDGs, run by **UNDP** and **InfraDigital Foundation** in collaboration with **Tencent**. The team is now submitting it to the **UNDP Youth AI4SDGs Impact Challenge 2027**.

| | |
|---|---|
| **Innovation topic** | Climate Adaptation & Resilience |
| **SDGs** | Primary **SDG 13.1** (resilience to climate hazards) & **13.3** (climate literacy, adaptation, early warning); supporting 11.5, 3.9, and 15 |
| **Hazard focus** | Forest & land fires and smoke, with floods and extreme weather as complementary hazards |
| **Initial test cities** | Palangka Raya, Pekanbaru, Palembang, Pontianak, Samarinda, North Jakarta |
| **Prototype** | [siagaai.stynw.com](https://siagaai.stynw.com) · proposal figures: [s.id/SiagaAI](https://s.id/SiagaAI) |
| **Mentor** | Fathan Nidar |

**Relevant programme timeline**

| Activity | Dates |
|---|---|
| AI4SDGs Lab & Innovation Challenge | 28 November – 3 December 2026 |
| Innovation Development & Mentorship | 28 November – 3 December 2026 |
| Training of Trainers (sharing AI literacy with communities) | 30 November – 5 December 2026 |
| **Innovation Pitch Day** | **12 – 13 December 2026** |

## 🚨 Problem

In 2025 Indonesia recorded **3,233 disaster events**, close to **9 per day**, and **99%** of them were hydrometeorological (floods, extreme weather, forest and land fires) — hazards that **can be forecast in advance**.

<img src="images/readme/01-disaster-facts.webp" alt="Indonesia disaster facts 2025" width="100%" />

The problem is **not a lack of data** but data that does not speak to people. Hazard information is:

- **scattered** across many portals and formats;
- **technical**: raw numbers such as *"PM2.5 182 µg/m³"* or *"24 hotspots"* with no meaning attached;
- **generic**: one warning per province, the same for everyone.

The result: **early warnings exist, but early action does not happen**.

<img src="images/readme/02-problem.webp" alt="The gap between information, understanding and action" width="100%" />

## 💡 Solution

SiagaAI is a **personal risk translator**. Four stages remove the barriers between information and action, one by one.

<img src="images/readme/03-solution.webp" alt="SiagaAI solution: Detect, Understand, Personalize, Act" width="100%" />

| Stage | Question | Implementation |
|---|---|---|
| **01 Detect** | What is happening? | Live data from BMKG (forecasts, early warnings, earthquakes), NASA FIRMS, CAMS, GloFAS |
| **02 Understand** | What does the data mean? | **Siaga Risk Engine**: a 0–100 score per hazard, deterministic and tested |
| **03 Personalize** | What does it mean for me? | Exposure modifiers from occupation, transport, activity, and family age groups |
| **04 Act** | What should I do? | AI writes the brief, personal impact, three-phase action plan, family plan, and answers questions |

## 🏆 What sets it apart

<img src="images/readme/04-positioning.webp" alt="SiagaAI positioning compared with existing services" width="100%" />

1. **Personal risk**: the score adapts to occupation, transport, and family members.
2. **Many hazards, one score**: wildfire, smoke, flood, and extreme weather assessed together.
3. **Straight to action**: a *Now / Next few hours / If it gets worse* checklist.
4. **Honest AI**: the algorithm calculates, AI explains, and the source of every number is shown.
5. **Accessible**: no login required, installable (PWA), useful offline, bilingual (ID/EN), dark/light mode.

## ✨ Features

| Feature | Description |
|---|---|
| 🏠 **Siaga Dashboard** | Answers *"How safe is your location today?"* in 5 seconds: personal/location Siaga Score with trend, 4 hazard cards, nearby map, **SiagaAI Brief**, 24-hour weather chart, safe outdoor hours, PM2.5, official warnings, and a data-freshness panel |
| 📍 **Smart location** | GPS (only with permission, never stored), city/regency search, saved places, and high-risk region shortcuts |
| 🗺️ **Siaga Map** | WebGL map with 8 layers: hotspot clusters, heatmap, activity by province, BMKG warnings, city weather, PM2.5, earthquakes, community reports |
| 🧭 **Regional summary** | Click a province: 24 h / 7 day hotspots, trend, daily chart, capital-city weather, risk score, BMKG warnings, and **Explain with AI** |
| ✨ **My Risk** | *"What does it mean for me?"*: change your profile and watch the score change, per-indicator contributions, safe-hours index, a 4-persona comparison, and an AI personal impact analysis |
| ♿ **Accessibility Mode** | Alerts everyone can understand. Voluntary profiles (no diagnosis) for **Deaf** users (red DANGER screen + repeating vibration + picture steps), **blind / low-vision** users (alerts & steps read aloud, *Repeat* button), **physical disability** (earlier *Get ready* alerts, mobility-aid list, *I need evacuation help* button) and **intellectual disability** (short sentences, one step per screen, tap the companion's photo to call, *I am safe*). A companion contact + one-tap WhatsApp message with your location, alert drills, high contrast & reduced motion. Stored on the device only |
| 🔔 **Alert Center** | BMKG early warnings, BMKG earthquakes, and SiagaAI indicative signals in 4 levels. Earthquake levels account for **distance and age** relative to the user |
| 📋 **AI Action Plan** | A three-phase plan you can tick off, share, print, keep, and open offline, plus an **emergency go-bag** checklist and tap-to-call emergency numbers (112, 117, 113, 115, 119, 110, 123) |
| 👨‍👩‍👧 **Family Siaga** | Risk per family member (toddlers, children, older adults, high exposure), priority status, and a family action plan |
| 📡 **Family Circle** | Opt-in live tracking for one family: join with a private invite code, see everyone on one map, share a *Safe / Evacuating / Need help* status, send an **SOS**, or ask for a check-in. Exact or approximate (±1 km) location, shared only while the app is open |
| 💬 **Ask Ara** | A contextual AI assistant (knows your location, score, weather, profile) with suggested questions and follow-ups |
| 📣 **Community Reports** | Incident reports with compressed, EXIF-stripped photos and optional GPS, realtime via Supabase. Every report starts as **"Unverified"** and is verified only after ≥ 3 other residents or an officer confirm it |
| 🏅 **Volunteer Leaderboard** | Points for verified reports, photo evidence, and accurate validation, with a penalty for rejected reports; five levels, badges, and monthly rankings. Points are computed in the database, not on the client |
| 📚 **Data & Methodology** | Data sources, weights (rendered straight from the engine code), the role of AI, privacy, and limitations |
| 📶 **Offline-first PWA** | Installable, app shell & basemap cached, stale data always labelled, local notifications for important alerts |

The mascot **Ara**, a preparedness volunteer, guides users on every page and is the primary persona: a motorcycle-riding student in Palangka Raya who lives with her grandmother and younger brother.

## 📱 Screens

<img src="images/readme/08-ui-desktop.webp" alt="SiagaAI desktop screens" width="100%" />

<img src="images/readme/09-ui-mobile.webp" alt="SiagaAI mobile screens" width="100%" />

## 🎬 Demo walkthrough

> **Live:** [siagaai.stynw.com](https://siagaai.stynw.com) · **No login needed**; every core feature works as a guest.
> Demo account (optional, to try sync & Community Reports): `demo@siagaai.id` / `SiagaAI2026!`. Switch language with the ID/EN control in the top bar.

<img src="images/readme/07-user-flow.webp" alt="SiagaAI user flow" width="100%" />

1. On the landing page, click **Check My Location** (or **Explore Siaga Map**).
2. On the **Dashboard**, review the Siaga Score, hazard cards, nearby map, and **SiagaAI Brief**.
3. In the *Explore* card, pick another high-risk region such as **Palangka Raya** or **Pekanbaru**.
4. Open **My Risk** → **Analyse personal impact**. Switch transport to *Car* and watch the score change.
5. Open **Action Plan** → **Create My Action Plan**, then tick a few steps.
6. Open **Siaga Map**, click a province, then **Explain with AI**.
7. Click **Ask Ara** and try *"I'm riding a motorcycle to campus at 8 tomorrow. How does it look?"*.
8. Open **Accessibility Mode** (hand-heart icon in the top bar or the *Preparedness* menu), pick e.g. *Deaf* + *Physical disability*, add a companion, then press **Start alert drill** to see the DANGER screen → picture steps → contact your companion.

A small label under every AI answer shows which provider produced it (**Google Gemini**, **Groq**, or the *Local Reasoner* when offline).

## 🏗️ Architecture

<img src="images/readme/06-architecture.webp" alt="SiagaAI system architecture" width="100%" />

- The **frontend (React PWA)** reads CORS-enabled public data straight from the source and computes risk **on the user's device**.
- The **serverless API (Vercel Edge)** handles sources without CORS and every secret. Its logic lives once in `backend/core/` and runs on Vercel Edge, Supabase Edge (Deno), and the Vite dev server.
- **Supabase (optional)** adds accounts, cross-device sync, report photos, and realtime. Without it, data stays safely on the device.

| Endpoint | Purpose |
|---|---|
| `POST /api/ai` | LLM gateway: validation, rate limiting, structured prompts, provider & model fallback chain, JSON schema validation |
| `GET /api/hotspots?range=7d\|24h` | NASA FIRMS proxy (CSV → compact JSON, de-duplicated, 30-minute CDN cache) |
| `GET /api/alerts` | BMKG Nowcast proxy (RSS → JSON, 10-minute cache) |
| `GET /api/health` | Integration status (no secrets exposed) |

**Graceful degradation:** every source has a fallback. BMKG fails → Open-Meteo; FIRMS fails → labelled snapshot; LLM fails → *Local Reasoner*; offline → labelled cached data. Details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## 📐 Siaga Risk Engine

Code: [`frontend/src/features/risk/engine/`](frontend/src/features/risk/engine) · Full write-up: [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md)

1. **Hazard score (0–100)** = Σ (normalised indicator × weight):

   | Hazard | Indicators (weight) |
   |---|---|
   | 🔥 Wildfire | Hotspot proximity & density 30% · Recency 20% · Dryness 15% · Wind 15% · PM2.5 20% |
   | 💨 Smoke | PM2.5 50% · Upwind hotspots 30% · Visibility 20% (never below the measured PM2.5 score at ≥ 35 µg/m³) |
   | 🌊 Flood | 24 h rainfall 35% · Peak intensity 25% · GloFAS discharge anomaly 20% · BMKG warning 20% |
   | ⛈️ Extreme weather | Thunderstorms 35% · Wind gusts 25% · Rain probability 20% · Heat 20% |

2. **Missing data ≠ zero.** Its weight is redistributed proportionally and confidence is lowered; below 40% coverage the hazard is not scored.
3. **Location score** = 85% dominant hazard + 15% second hazard.
4. **Personal score** = hazard score × exposure modifier (clamped to **0.8–1.3**), per hazard.
5. **Categories**: 0–20 Safe · 21–40 Low · 41–60 Moderate · 61–80 High · 81–100 Critical, always shown as **colour + icon + text**.
6. Presented as an **Indicative Siaga Score**: a decision aid, **not an official warning**.

## 🤖 AI integration

Full design in [`ai/README.md`](ai/README.md).

- **Tasks**: SiagaAI Brief, personal impact, action plan, family plan, regional explanation, and the Ask Ara assistant.
- **Secure path**: PWA → `/api/ai` → LLM. API keys live only on the server.
- **Provider chain**: **Google Gemini** (primary) → **Groq** → OpenRouter → **Local Reasoner** (deterministic, runs in the browser and offline). Each provider has several candidate models, so retired or overloaded models are skipped automatically. If the primary has not answered within 6 seconds, the next provider starts in parallel and the first valid answer wins; all attempts share a 22-second deadline.
- **Guardrails**: request validation, 32 KB payload limit, per-IP rate limiting, schema-validated JSON output, output sanitising, and a system prompt that forbids inventing numbers or calling hotspots "fires".
- **Privacy-minimal context**: only structured data is sent; coordinates are rounded to ±1 km, with no names, emails, or medical data.
- **Grounding**: recommendations are anchored in a preparedness action library based on BNPB, BMKG, and Ministry of Health guidance.

## 🧰 Tech stack

<img src="images/readme/05-method-tech.webp" alt="SiagaAI development method and technologies" width="100%" />

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 7, TypeScript 5.9 (strict), React Router 7 |
| UI | Tailwind CSS v4, shadcn/ui component patterns on Radix UI, Lucide, Plus Jakarta Sans & IBM Plex Mono |
| Maps & charts | MapLibre GL JS (WebGL), Recharts |
| State & forms | TanStack Query (cache, retry, offline), Zustand (persist), React Hook Form + Zod |
| Backend | Vercel Edge Functions (alternative: Supabase Edge Functions) |
| Database & Auth | Supabase: PostgreSQL + Row Level Security, Auth, Storage, Realtime |
| AI | Google Gemini, Groq, OpenRouter, SiagaAI Local Reasoner |
| PWA | vite-plugin-pwa (Workbox) |
| Quality | ESLint (typescript-eslint), Prettier, Vitest |

## 🛰️ Data sources

| Source | Data | Access |
|---|---|---|
| **BMKG** Weather Forecast (adm4) | Temperature, humidity, wind, conditions every 3 h | Direct |
| **BMKG** Early Weather Warnings (Nowcast) | Warnings per province + validity | `/api/alerts` |
| **BMKG** Earthquake Information (TEWS) | Latest & M5+ earthquakes | Direct |
| **NASA FIRMS** VIIRS NRT (NOAA-20/21, S-NPP) | 7-day hotspots, confidence, FRP | `/api/hotspots` (+ labelled snapshot) |
| **Open-Meteo** Forecast | Hourly rain & probability, gusts, visibility | Direct |
| **Copernicus CAMS** via Open-Meteo | PM2.5, PM10, US AQI (model) | Direct |
| **Copernicus GloFAS** via Open-Meteo | 30-day river discharge + 7-day forecast | Direct |
| Province boundaries (ans-4175, MIT) | 34 provinces, simplified | Static |

The app shows the **"Source: BMKG"** attribution required by BMKG.

## 💻 Run locally

Requirement: **Node.js ≥ 20**.

```bash
git clone https://github.com/StyNW7/SiagaAI.git
cd SiagaAI/frontend
npm install
npm run dev        # http://localhost:5173 (frontend + /api through the Vite bridge)
```

**The app is fully functional without any API key**: AI uses the Local Reasoner, hotspots use the public FIRMS feed, and accounts use device mode. To enable the LLMs, copy `.env.example` to `.env` at the **repository root**:

| Variable | Where | Notes |
|---|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server | Primary LLM. Free key: [Google AI Studio](https://aistudio.google.com/apikey) |
| `GROQ_API_KEY`, `GROQ_MODEL` | Server | Fast fallback. Free key: [console.groq.com](https://console.groq.com/keys) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Server | Second fallback (optional) |
| `FIRMS_MAP_KEY` | Server | Optional: NASA FIRMS Area API (public feed is used without it) |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Client | Optional: auth, sync, realtime (the anon key is public by design, protected by RLS) |
| `VITE_AI_ENDPOINT` | Client | Optional: point AI at a Supabase Edge Function |

`*_MODEL` may be left empty; the gateway ships with default and fallback models. **Never commit `.env`.**

## 🚀 Deployment

Production runs on **Vercel**: [siagaai.stynw.com](https://siagaai.stynw.com) · integration status: [`/api/health`](https://siagaai.stynw.com/api/health).

**Vercel** (free, recommended):

1. Import the repository with **Root Directory = repo root**. `vercel.json` already sets install, build, output, SPA rewrites, security headers, and the Edge Functions in `api/`.
2. Add environment variables under *Settings → Environment Variables* (at least `GEMINI_API_KEY` and `GROQ_API_KEY`), then **Redeploy**.
3. Open `/api/health` and check that `"ai"` lists the active providers.

**Supabase** (optional):

```bash
cd backend
supabase link --project-ref <PROJECT_REF>   # project ID from the Supabase dashboard
supabase db push                              # schema + RLS + storage + realtime
supabase functions deploy siaga-ai hotspots   # alternative gateway (optional)
```

Run `backend/supabase/seed.sql` once in the SQL Editor to create the demo account, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` on Vercel.

## 🗂️ Repository layout

```text
.
├── frontend/              # React PWA
│   ├── public/            # brand, PWA icons, Ara mascot, province boundaries, FIRMS snapshot
│   └── src/
│       ├── app/           # router, error boundary
│       ├── components/    # ui/ (shadcn patterns), common/ (brand, risk, data-state, Ara)
│       ├── features/      # risk/engine (+ tests), map, ai, alerts, community, story, pwa, …
│       ├── pages/         # landing, dashboard, map, risk, alerts, action plan, family, …
│       ├── services/      # weather, hazards, geo, ai (client, context, local reasoner), supabase
│       ├── hooks/ stores/ data/ lib/ types/
├── api/                   # Vercel Edge Functions (thin wrappers around backend/core)
├── backend/
│   ├── core/              # runtime-agnostic handlers: ai-gateway, hotspots, alerts (+ tests)
│   └── supabase/          # migrations (schema + RLS), Edge Functions, seed
├── ai/                    # AI contracts (schemas, validators), prompt library, AI design
├── docs/                  # ARCHITECTURE.md, METHODOLOGY.md
├── images/                # logo, README figures (readme/) and their HTML source (source/)
└── vercel.json
```

## ✅ Quality & testing

```bash
cd frontend
npm run test        # 52 Vitest tests
npm run lint        # ESLint
npm run typecheck   # strict TypeScript
npm run build       # typecheck + production build + service worker
```

Automated tests cover score curves and categories, weight redistribution, wildfire/flood scenarios, exposure-modifier bounds, hotspot proximity and wind direction, province matching, safe time windows, the BMKG RSS and FIRMS CSV parsers, FIRMS Area API windows, distance-aware earthquake levels, AI request/schema validation, JSON extraction, rate limiting, Family Circle (invite codes and payload validation), the gamification SQL (verification, anti-cheat, points, leaderboards), and Accessibility Mode (phone-number normalisation, WhatsApp links, emergency step content, drill messages, and inclusive action filtering).

Manual testing: every page at 360–1440 px with no horizontal overflow, dark/light mode, ID/EN, every data state (loading, success, error, snapshot, offline), and accessibility (skip link, visible focus, ARIA, risk = colour + icon + text). All four Edge Functions were verified with the `@vercel/node` builder.

## 🔒 Privacy & security

- GPS is read only after permission and **never stored** unless the user chooses *Save location*.
- Score history and reports keep rounded coordinates (±1 km). No medical data; family profiles hold only age group and exposure.
- **Family Circle** is opt-in: live positions travel over Supabase Realtime and are never written to the database; each device keeps only the last state it saw, coarsened to ~100 m.
- Report photos are compressed and stripped of EXIF/GPS on the device; report text is sanitised.
- Supabase uses **Row Level Security** on every user-owned table, uploads are limited to the owner's folder, and report votes and points go through `SECURITY DEFINER` functions, with a limit of 10 reports per 24 hours.
- **Accessibility Mode** preferences and companion contacts are voluntary, stored on the device only, and can be deleted. The AI gateway receives only need categories (no names, numbers, or diagnoses). Location is sent to a companion only when the user presses the button.
- API keys stay on the server; security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) are set in `vercel.json`.

## ⚠️ Limitations

- Hotspots are **satellite thermal detections**, not confirmed fires.
- PM2.5 comes from the CAMS **model** (±40 km resolution), not local sensors; GloFAS is ±5 km and does not model urban drainage or tidal flooding.
- The map uses 34 province boundaries (before the 2022 Papua split); new provinces map to their parent province.
- Weights and thresholds are **documented heuristics** not yet calibrated against historical events.
- Gateway rate limiting is per instance; production scale needs a shared store.
- Accessibility Mode sound, vibration & notifications depend on the device, browser & permissions (vibration is mostly Android-only); alerts while the app is closed are still in development.

## 🧪 Pilot plan & sustainability

| Stage | Activities |
|---|---|
| **1** · Month 1 | Stabilise the prototype, check data sources & status, test API-failure paths, tidy the core flow and docs |
| **2** · Month 2 | User testing in the six cities, including people with disabilities and older adults; refine Accessibility Mode |
| **3** · Months 3–4 | Calibrate scores against historical events with prospective BPBD/academic partners; evaluate false and missed alerts |
| **4** · Months 5–6 | Test notifications, institutional support, and funding model; regional languages & WhatsApp/SMS only after the core passes testing |

**Initial test target:** 60 participants (~10 per city), including at least 12 people with disabilities or older adults. Success indicators:

- ≥ 80% can explain the main hazard, the data limitations, and one suitable action;
- ≥ 80% complete the core flow unaided within 3 minutes;
- ≥ 70% report one preparedness action within 7 days.

Pre-field-test requirement: **zero invented numbers and zero harmful advice** across the prepared AI test cases. These figures are targets, not results already achieved.

**Business model (hypothesis, no transactions yet):** core safety information **stays free**.

| Service | Price | Value |
|---|---|---|
| Siaga Publik (B2C) | Free | Every core feature for residents |
| Siaga Plus (B2C) | Rp15,000/month | Multiple locations, non-emergency personal reminders, history |
| Siaga Institusi (B2B) | From Rp500,000/month | Multi-location dashboard for schools, campuses, companies |
| Siaga Daerah (B2G) | Annual contract | Regional dashboard & data integration for BPBD |
| Partnerships & API | By agreement | CSR/NGO support and aggregate data; **personal data is never sold** |

## 🌏 Impact & SDGs

| SDG | Intended contribution |
|---|---|
| **13.1** Climate Action | Household resilience and adaptive capacity against wildfires, smoke, floods, and extreme weather |
| **13.3** Climate Action | Climate-risk literacy and early warnings that lead to early action |
| **11.5** Sustainable Cities | Community preparedness to reduce disaster impact |
| **3.9** Good Health | Understanding exposure to smoke and air pollution |
| **15** Life on Land | Wildfire hotspot monitoring |

These are **innovation goals to be evaluated through the pilot**, not proven impact. Aligned with the **Sendai Framework** (Priorities 1 & 4) and the UN **Early Warnings for All** initiative.

## 📜 Credits & AI disclosure

**Open source:** React, React Router, Vite, TypeScript, Tailwind CSS, Radix UI, shadcn/ui (component patterns), Lucide, MapLibre GL JS, Recharts, TanStack Query, Zustand, React Hook Form, Zod, Sonner, vite-plugin-pwa/Workbox, Supabase JS, Fontsource, class-variance-authority, clsx, tailwind-merge, sharp, Vitest, ESLint, Prettier.

**Data:** BMKG, NASA FIRMS, Open-Meteo (CC BY 4.0) with Copernicus CAMS & GloFAS, © OpenStreetMap contributors, OpenFreeMap/CARTO, ans-4175/peta-indonesia-geojson (MIT), Nominatim, BigDataCloud. 2025 disaster statistics: BNPB.

**AI disclosure:** development of this repository was assisted by the AI coding assistant **Claude Code (Anthropic)** for code, documentation, and testing, as also disclosed in the proposal. All product decisions, reviews, and testing are the team's responsibility. Inside the product, AI (Gemini/Groq) only explains the algorithm's results.

## 👤 Team

**Group 33 · AI4SDGs Lab Indonesia 2026** · Mentor: Fathan Nidar

| Role | Name | Institution |
|---|---|---|
| Team Lead | Stanley Nathanael Wijaya | BINUS University |
| Member | Jovan Diego Benedictus Situngkir | Politeknik Siber dan Sandi Negara (Poltek SSN) |

---

<div align="center">
<sub>SiagaAI is a decision-support platform and <b>does not replace official warnings or instructions</b> from BMKG, BNPB, BPBD, and the authorities. In an emergency, call <b>112</b>.</sub>
</div>
