import { afterEach, describe, expect, it, vi } from "vitest";
import { GeminiProvider } from "./gemini";
import { parseModelList } from "./index";

const label = {
  title: "Navy crewneck tee",
  categoryMajor: "tops",
  categoryMinor: "t-shirt",
  essentialSlotId: "M-TOP-01",
  colors: { primary: "navy", secondary: [], tone: "dark_neutral" },
  material: "cotton jersey",
  weightLevel: "mid",
  seasons: ["spring", "summer"],
  fit: "regular",
  role: "staple",
};

const ok = () =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(label) }] } }] }));
const fail = (status: number) => new Response(JSON.stringify({ error: { message: "busy" } }), { status });
const input = { image: { mimeType: "image/jpeg", base64: "" }, gender: "male" as const };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("GeminiProvider model fallback", () => {
  it("retries once on 503, then falls back to the next model", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok());
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const p = new GeminiProvider("k", ["primary", "backup"]);
    const pending = p.labelGarment(input);
    await vi.runAllTimersAsync();
    const out = await pending;

    expect(out.essentialSlotId).toBe("M-TOP-01");
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.map((u) => u.split("/models/")[1])).toEqual([
      "primary:generateContent",
      "primary:generateContent",
      "backup:generateContent",
    ]);
    expect(p.name).toBe("gemini:backup");
  });

  it("does not fall back on a non-transient error (e.g. 400) and reports bad_request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(fail(400));
    vi.stubGlobal("fetch", fetchMock);
    await expect(new GeminiProvider("k", ["a", "b"]).labelGarment(input)).rejects.toMatchObject({
      name: "AIError",
      code: "bad_request",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps exhausted 429 responses to rate_limited and 503 responses to upstream", async () => {
    vi.useFakeTimers();
    const fetch429 = vi.fn().mockResolvedValue(fail(429));
    vi.stubGlobal("fetch", fetch429);
    const p429 = new GeminiProvider("k", ["a"]).labelGarment(input);
    const assert429 = expect(p429).rejects.toMatchObject({ name: "AIError", code: "rate_limited" });
    await vi.runAllTimersAsync();
    await assert429;

    const fetch503 = vi.fn().mockResolvedValue(fail(503));
    vi.stubGlobal("fetch", fetch503);
    const p503 = new GeminiProvider("k", ["a"]).labelGarment(input);
    const assert503 = expect(p503).rejects.toMatchObject({ name: "AIError", code: "upstream" });
    await vi.runAllTimersAsync();
    await assert503;
  });

  it("parses GEMINI_MODEL as a comma-separated list with defaults", () => {
    expect(parseModelList(" x , y ,")).toEqual(["x", "y"]);
    expect(parseModelList(undefined).length).toBeGreaterThan(1);
  });
});
