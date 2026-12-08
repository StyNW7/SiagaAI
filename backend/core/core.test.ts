import { afterEach, describe, expect, it, vi } from "vitest";
import { validateOutput, validateRequest } from "../../ai/contracts.ts";
import { buildPrompt, SYSTEM_PROMPT } from "../../ai/prompts.ts";
import { extractJson, handleAi } from "./ai-gateway.ts";
import { parseIndoDate, parseNowcastRss } from "./alerts.ts";
import { areaUrls, parseFirmsCsv } from "./hotspots.ts";
import { rateLimit } from "./http.ts";

describe("BMKG nowcast parser", () => {
  const rss = `<?xml version="1.0"?><rss><channel><lastBuildDate>Sun, 22 Nov 2026 02:30:21 +0000</lastBuildDate>
    <item><title>Hujan Lebat disertai Petir di Sumatera Utara</title>
    <link>https://www.bmkg.go.id/alerts/nowcast/id/CSU20261122001_alert.xml</link>
    <description>Hujan lebat disertai petir akan terjadi pada 22 November 2026, 09:40 WIB di sebagian wilayah Sumatera Utara, khususnya di AEK KUASAN, AIR BATU dan MEDANG DERAS. Kondisi ini berpotensi menimbulkan banjir lokal.
    Kondisi diperkirakan dapat berlangsung hingga 22 November 2026, 12:40 WIB.</description>
    <pubDate>Sun, 22 Nov 2026 02:30:00 +0000</pubDate></item></channel></rss>`;

  it("extracts province, areas, hazard and validity", () => {
    const { warnings, publishedAt } = parseNowcastRss(rss);
    expect(publishedAt).toBe("2026-11-22T02:30:21.000Z");
    expect(warnings).toHaveLength(1);
    const w = warnings[0];
    expect(w.id).toBe("CSU20261122001");
    expect(w.province).toBe("Sumatera Utara");
    expect(w.hazard).toBe("storm");
    expect(w.areas).toContain("AIR BATU");
    expect(w.expiresAt).toBe("2026-11-22T05:40:00.000Z");
  });

  it("parses Indonesian dates in WIB/WITA/WIT", () => {
    expect(parseIndoDate("22 November 2026, 12:40 WIB")).toBe(
      "2026-11-22T05:40:00.000Z",
    );
    expect(parseIndoDate("1 Desember 2026, 08:00 WITA")).toBe(
      "2026-12-01T00:00:00.000Z",
    );
    expect(parseIndoDate("tanggal tidak valid")).toBeNull();
  });
});

describe("NASA FIRMS CSV parser", () => {
  it("keeps only detections inside the Indonesian bounding box", () => {
    const csv = [
      "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight",
      "-2.5,114.1,340,0.4,0.4,2026-11-21,0545,N20,nominal,2.0NRT,300,12.34,D",
      "14.5,121.0,330,0.4,0.4,2026-11-21,0545,N20,high,2.0NRT,300,5,D",
    ].join("\n");
    const rows = parseFirmsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual([
      -2.5,
      114.1,
      "2026-11-21T05:45",
      "N20",
      "n",
      12.3,
      "D",
      null,
    ]);
  });

  it("splits 7 days into Area API windows of at most 5 days", () => {
    const now = new Date("2026-11-23T10:00:00Z");
    const urls = areaUrls("KEY", "7d", now);
    expect(urls).toHaveLength(6); // 3 satellites x 2 windows
    for (const u of urls) {
      const days = Number(u.split("/").at(u.endsWith("-17") ? -2 : -1));
      expect(days).toBeGreaterThanOrEqual(1);
      expect(days).toBeLessThanOrEqual(5);
    }
    expect(urls.filter((u) => u.endsWith("/2/2026-11-17"))).toHaveLength(3);
    expect(areaUrls("KEY", "24h", now).every((u) => u.endsWith("/1"))).toBe(true);
  });
});

describe("AI gateway guards", () => {
  it("extracts JSON even when wrapped in code fences", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson("no json here")).toBeNull();
  });

  it("rejects malformed requests and unknown tasks", () => {
    expect(validateRequest({ task: "hack", context: {} }).ok).toBe(false);
    expect(validateRequest({ task: "brief", context: {} }).ok).toBe(false);
    const ctx = {
      location: { name: "Bengkulu", lat: -3.8, lon: 102.3 },
      risk: {},
    };
    expect(validateRequest({ task: "assistant", context: ctx }).ok).toBe(false);
    expect(
      validateRequest({
        task: "assistant",
        context: ctx,
        messages: [{ role: "user", content: "Halo" }],
      }).ok,
    ).toBe(true);
  });

  it("validates model output against the task schema", () => {
    expect(validateOutput("brief", { headline: "x" })).toBeNull();
    expect(
      validateOutput("action-plan", {
        title: "Rencana",
        summary: "Ringkas",
        rightNow: ["a", "b"],
        nextHours: ["c", "d"],
        ifWorsens: ["e", "f"],
        officialNote: "Ikuti BMKG",
      }),
    ).not.toBeNull();
  });

  it("keeps the no-fabrication rule in the system prompt and puts context last", () => {
    expect(SYSTEM_PROMPT).toMatch(/Jangan pernah mengarang/);
    const p = buildPrompt("assistant", { location: { name: "X" } } as never, [
      { role: "user", content: "Kenapa?" },
    ]);
    expect(p.messages.at(-1)).toEqual({ role: "user", content: "Kenapa?" });
  });

  it("rate-limits bursts per key", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).ok).toBe(true);
    expect(rateLimit(key, 3, 60_000).ok).toBe(false);
  });
});

describe("AI gateway hedged providers", () => {
  const plan = {
    title: "Rencana",
    summary: "Ringkas",
    rightNow: ["a", "b"],
    nextHours: ["c", "d"],
    ifWorsens: ["e", "f"],
    officialNote: "Ikuti BMKG",
  };
  const env = { GEMINI_API_KEY: "g", GROQ_API_KEY: "q" };
  const request = () =>
    new Request("http://local/api/ai", {
      method: "POST",
      headers: { "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` },
      body: JSON.stringify({
        task: "action-plan",
        context: { location: { name: "Palangka Raya", lat: -2.2, lon: 113.9 }, risk: {} },
      }),
    });
  const geminiReply = () =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(plan) }] } }] }));
  const groqReply = () =>
    new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(plan) } }] }));

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("starts the fallback after the hedge delay and cancels the slow primary", async () => {
    vi.useFakeTimers();
    let geminiAborted = false;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init: RequestInit) => {
        if (url.includes("googleapis"))
          return new Promise((_, reject) =>
            init.signal?.addEventListener("abort", () => {
              geminiAborted = true;
              reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
            }),
          );
        return Promise.resolve(groqReply());
      }),
    );
    const pending = handleAi(request(), env);
    await vi.advanceTimersByTimeAsync(6_100);
    const body = (await (await pending).json()) as { provider: string };
    expect(body.provider).toBe("Groq");
    expect(geminiAborted).toBe(true);
  });

  it("keeps the primary when it answers quickly", async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(url.includes("googleapis") ? geminiReply() : groqReply()),
    );
    vi.stubGlobal("fetch", fetchMock);
    const body = (await (await handleAi(request(), env)).json()) as { provider: string };
    expect(body.provider).toBe("Google Gemini");
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("groq"))).toBe(false);
  });
});
