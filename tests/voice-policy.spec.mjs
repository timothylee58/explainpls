import { test, expect } from "@playwright/test";
import { transcribe } from "../convex/providers.ts";
import { encodeVoiceWav, validVoiceClip } from "../convex/voicePolicy.ts";

test("AssemblyAI English and Malay path uses current models and cleans up", async () => {
  const oldKey = process.env.ASSEMBLYAI_API_KEY;
  const oldFetch = globalThis.fetch;
  const calls = [];
  const budgets = [];
  process.env.ASSEMBLYAI_API_KEY = "fake-test-key-never-sent";
  globalThis.fetch = async (url, init) => {
    calls.push({
      url: String(url),
      method: init?.method || "GET",
      body: init?.body,
    });
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    if (String(url).endsWith("/upload")) {
      expect(validVoiceClip(init.body)).toBe(true);
      expect(init.headers["Content-Type"]).toBe("application/octet-stream");
      return Response.json({ upload_url: "https://example.invalid/fake.wav" });
    }
    if (String(url).endsWith("/transcript"))
      return Response.json({ id: "fake-job" });
    return Response.json({ status: "completed", text: "How much is due?" });
  };
  const ctx = {
    runMutation: async (_ref, args) => {
      budgets.push(args.kind);
      return true;
    },
  };
  try {
    const clip = encodeVoiceWav(new Float32Array(1600));
    for (const lang of ["en", "ms"]) {
      const start = calls.length;
      expect(await transcribe._handler(ctx, { clip, lang })).toBe(
        "How much is due?",
      );
      const request = JSON.parse(calls[start + 1].body);
      expect(request.speech_models).toEqual([
        "assemblyai-stt-3-7",
        "universal-2",
      ]);
      expect(request.language_code).toBe(lang);
      expect(calls[start + 3].method).toBe("DELETE");
    }
    expect(budgets).toEqual(["transcript", "transcript"]);
    expect(calls).toHaveLength(8);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.ASSEMBLYAI_API_KEY;
    else process.env.ASSEMBLYAI_API_KEY = oldKey;
  }
});

test("invalid audio, unsupported locale and exhausted quota stop before HTTP", async () => {
  const oldKey = process.env.ASSEMBLYAI_API_KEY;
  const oldFetch = globalThis.fetch;
  let budgetCalls = 0;
  let providerCalls = 0;
  process.env.ASSEMBLYAI_API_KEY = "fake-test-key-never-sent";
  globalThis.fetch = async () => {
    providerCalls++;
    throw new Error("unexpected network");
  };
  const ctx = {
    runMutation: async () => {
      budgetCalls++;
      return false;
    },
  };
  try {
    const clip = encodeVoiceWav(new Float32Array(1600));
    await expect(
      transcribe._handler(ctx, { clip: new ArrayBuffer(64), lang: "en" }),
    ).rejects.toThrow("Provider unavailable");
    await expect(
      transcribe._handler(ctx, { clip, lang: "yue" }),
    ).rejects.toThrow("Provider unavailable");
    expect(budgetCalls).toBe(0);
    await expect(
      transcribe._handler(ctx, { clip, lang: "en" }),
    ).rejects.toThrow("Demo usage limit reached");
    expect(budgetCalls).toBe(1);
    expect(providerCalls).toBe(0);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.ASSEMBLYAI_API_KEY;
    else process.env.ASSEMBLYAI_API_KEY = oldKey;
  }
});

test("browser normalizes a synthetic audio clip to validated PCM", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const voicePath = "/src/voice.ts";
    const policyPath = "/convex/voicePolicy.ts";
    const { encodeRecordedVoice } = await import(voicePath);
    const { encodeVoiceWav, validVoiceClip } = await import(policyPath);
    const samples = new Float32Array(1600);
    const blob = new Blob([encodeVoiceWav(samples)], { type: "audio/wav" });
    const encoded = await encodeRecordedVoice(blob);
    return { valid: validVoiceClip(encoded), bytes: encoded.byteLength };
  });
  expect(result).toEqual({ valid: true, bytes: 3244 });
});

test("recorded fake microphone audio is actually converted in Chromium", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { encodeRecordedVoice } = await import("/src/voice.ts");
    const { validVoiceClip } = await import("/convex/voicePolicy.ts");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    try {
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      const blob = await new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onerror = reject;
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: recorder.mimeType }));
        recorder.start();
        setTimeout(() => recorder.stop(), 400);
      });
      const wav = await encodeRecordedVoice(blob);
      return { valid: validVoiceClip(wav), size: wav.byteLength };
    } finally {
      stream.getTracks().forEach((track) => track.stop());
    }
  });
  expect(result.valid).toBe(true);
  expect(result.size).toBeGreaterThan(44);
  expect(result.size).toBeLessThanOrEqual(800044);
});
