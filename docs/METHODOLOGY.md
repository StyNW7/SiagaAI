# Siaga Risk Engine Methodology

> Implementation: `frontend/src/features/risk/engine/` · Tests: `engine.test.ts`
> The *Data & Methodology* page in the app renders the weights straight from the code constants, so the weights it shows cannot drift from the implementation.

## Principles

1. **Algorithm calculates, AI communicates.** Scores are 100% deterministic; the LLM only explains them.
2. **Unavailable data ≠ zero.** The weight of a missing indicator is redistributed proportionally to the available ones. *Coverage* is recorded and confidence is lowered accordingly:
   - high: ≥ 85%;
   - medium: ≥ 60%;
   - low: below that.

   A hazard is not scored when coverage is < 40%.
3. **No claim of scientific certainty.** The result is called an *Indicative Siaga Score*, not an official warning.

## Indicator normalisation (breakpoint curves)

| Indicator | Breakpoints (value → score) | Reference |
|---|---|---|
| Distance to nearest hotspot (km) | 0–5→100, 25→70, 50→40, 100→10, 150→0 | Local smoke-exposure heuristic |
| Hotspots within ≤ 50 km | 0→0, 3→30, 10→60, 30→90, 60→100 | Cluster density |
| Detection recency (hours) | ≤6→100, 24→65, 48→30, 96→0 | VIIRS overpass cycle |
| Relative humidity (%) | 30→100, 45→80, 60→45, 75→15, 90→0 | Fuel dryness |
| Wind speed (km/h) | 0→0, 5→10, 15→45, 25→80, 35→100 | Fire/smoke spread |
| PM2.5 (µg/m³) | 0→0, 15→5, 35→30, 55→55, 150→90, 250→100 | WHO / ISPU (Indonesia's air quality index) thresholds |
| Upwind hotspots ≤ 150 km | 0→0, 2→30, 10→65, 30→90, 60→100 | Smoke transport |
| Visibility (m) | 0→100, 1000→85, 3000→55, 5000→30, 10000→0 | Smoke/fog indication |
| 24 h rainfall (mm) | 0→0, 5→5, 20→35, 50→65, 100→90, 150→100 | BMKG daily rainfall classes |
| Peak intensity (mm/h) | 0→0, 5→15, 10→45, 20→75, 30→95, 40→100 | BMKG hourly rainfall classes |
| River discharge ratio | ≤1→0, 1.5→30, 2→55, 3→85, 4→100 | Anomaly vs 30-day mean (GloFAS) |
| Thunderstorm hours (24 h) | 0→0, 1→55, 3→80, 6→100 | WMO codes 95–99 |
| Wind gusts (km/h) | 20→10, 40→45, 60→80, 75→100 | Beaufort scale |
| Max rain probability (%) | 40→15, 70→55, 90→85, 100→100 | — |
| Maximum temperature (°C) | ≤31→0, 33→30, 35→60, 37→85, 40→100 | Heat stress |

## Weights per hazard

| Hazard | Indicators (weight) |
|---|---|
| 🔥 Wildfire | Proximity & density 30% · Recency 20% · Dryness 15% · Wind 15% · PM2.5 20% |
| 💨 Smoke | PM2.5 50% · Upwind hotspots 30% · Visibility 20% |
| 🌊 Flood | 24 h rainfall 35% · Peak intensity 25% · River discharge 20% · BMKG warning 20% |
| ⛈️ Extreme weather | Thunderstorms 35% · Gusts 25% · Rain probability 20% · Heat 20% |

Wildfire-specific rules:

- **Proximity** = 65% distance score + 35% density score.
- **Recency** is scaled by density: `0.3 + 0.7 × min(1, n≤50km / 5)`. A single isolated detection (possibly an industrial heat source) therefore does not count the same as a fire cluster.
- **Dryness** is dampened by rain: `× 1 / (1 + rain24h / 5)`.
- **With no thermal detection within 100 km**, the wildfire score is capped at **35**, because dry weather alone is not a fire.

Smoke-specific rule:

- **Measured PM2.5 floor**: from PM2.5 ≥ 35 µg/m³ (unhealthy for sensitive groups), the smoke score is never lower than the PM2.5 curve score. Upwind hotspots and visibility may *raise* the score but must not *dilute* an unhealthy PM2.5 reading. Without this rule, even an extreme PM2.5 value with no hotspots would only reach a score of about 50.

Wind direction: a hotspot counts as *upwind* when the bearing from the user to the hotspot is within ±45° of the direction the wind is coming from (meteorological convention). In other words, smoke from that point can be carried towards the user.

## Location composite

`Location score = 0.85 × dominant hazard + 0.15 × second hazard`

The dominant hazard determines the category, while the second hazard adds a small cumulative effect.

## Personal exposure modifiers

`Personal score (per hazard) = hazard score × modifier`. The modifier is clamped to **[0.80, 1.30]**.

| Factor | Wildfire | Smoke | Flood | Weather |
|---|---|---|---|---|
| Student | +3% | +4% | +4% | +4% |
| Office worker | −3% | −4% | −2% | −4% |
| Outdoor worker | +8% | +12% | +6% | +10% |
| Trader / vendor | +3% | +6% | +5% | +5% |
| Motorcycle | +3% | +8% | +8% | +8% |
| Walking | +2% | +6% | +6% | +6% |
| Car | −2% | −3% | +2% | −3% |
| Public transport | 0 | +3% | +4% | +3% |
| High / low exposure | +4% / −3% | +8% / −6% | +4% / −3% | +6% / −5% |
| Outdoor / indoor activity | +3% / −2% | +5% / −5% | +3% / −2% | +5% / −4% |
| Toddler | +5% | +18% | +10% | +8% |
| Child | +4% | +12% | +8% | +6% |
| Teenager | 0 | +3% | 0 | 0 |
| Older adult | +5% | +15% | +10% | +10% |

Family Siaga rules:

- **High priority**: score ≥ 61, **or** a vulnerable member (toddler/child/older adult) with a score ≥ 41.
- **Watch**: score ≥ 41, or a vulnerable member with a score ≥ 25.

## Categories

| Score | Category | Meaning |
|---|---|---|
| 0–20 | Safe | No significant hazard signal |
| 21–40 | Low | Basic awareness |
| 41–60 | Moderate | Prepare a plan, monitor developments |
| 61–80 | High | Adjust activities, prepare protection |
| 81–100 | Critical | Put safety first, follow official instructions |

Risk is always shown as **colour + icon + text**, never by colour alone.

## Outdoor activity index (hourly)

`index = max(rain, thunderstorm, heat, PM2.5)`, each 0–100.

A safe window is a run of 2–3 consecutive hours between 05:00 and 21:00 WIB (Western Indonesia Time, UTC+7) with the lowest mean index. At most two non-overlapping windows are selected.

## Data freshness

| Status | General | Hotspots | River discharge |
|---|---|---|---|
| Fresh | < 1 hour | < 6 hours | < 12 hours |
| Aging | < 6 hours | < 24 hours | < 48 hours |
| Stale | ≥ 6 hours | ≥ 24 hours | ≥ 48 hours |

Snapshot and offline data are rated *Aging* at best and are always labelled.

## Validation plan

The weights and thresholds above are product heuristics that have **not yet been calibrated**. The validation plan follows the AI4SDGs Lab 2026 proposal (Group 33):

- **Calibration** against historical event data (BNPB's DIBI disaster database, FIRMS & ISPU archives) with prospective BPBD/academic partners, using **separate data splits** for setting weights and for evaluation.
- **Error evaluation**: false alerts and missed events, compared across hazards, regions, and exposure groups.
- **AI testing**: numbers consistent with the engine, source attribution, plain language, and no advice beyond the data. Requirement before field testing: zero invented numbers and zero harmful advice across the test cases.
- **User testing** in six cities (Palangka Raya, Pekanbaru, Palembang, Pontianak, Samarinda, North Jakarta) with a target of 60 participants, including at least 12 people with disabilities or older adults. Indicators: ≥ 80% understand the main hazard, the data limitations, and one action; ≥ 80% complete the core flow unaided within 3 minutes; ≥ 70% take one preparedness action within 7 days. Results are reported per group so that access barriers are not hidden in averages.
