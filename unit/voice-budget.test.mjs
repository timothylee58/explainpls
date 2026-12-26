import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceBudget, limits } from "../convex/budgetPolicy.ts";
import {
  encodeVoiceWav,
  validVoiceClip,
  maxVoiceSeconds,
  voiceSampleRate,
  supportsAssemblyLanguage,
} from "../convex/voicePolicy.ts";

const dayStart = Date.UTC(2026, 11, 25, 0, 0, 0);
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

test("per-minute transcript limit cannot be exceeded", () => {
  const one = advanceBudget("transcript", null, dayStart);
  const two = advanceBudget("transcript", one, dayStart + 10);
  assert.equal(two.minuteCount, 2);
  assert.equal(advanceBudget("transcript", two, dayStart + 20), null);
  assert.equal(
    advanceBudget("transcript", two, dayStart + minute).minuteCount,
    1,
  );
});
test("hourly transcript limit survives minute rollover", () => {
  let state = null;
  for (let i = 0; i < limits.transcript.hour; i++) {
    state = advanceBudget("transcript", state, dayStart + i * minute);
    assert.ok(state);
  }
  assert.equal(
    advanceBudget("transcript", state, dayStart + 20 * minute),
    null,
  );
  assert.equal(advanceBudget("transcript", state, dayStart + hour).count, 1);
});
test("daily transcript cap survives hour rollover and resets only next UTC day", () => {
  let state = null;
  for (let i = 0; i < limits.transcript.day; i++) {
    state = advanceBudget("transcript", state, dayStart + i * 30 * minute);
    assert.ok(state);
  }
  assert.equal(state.dayCount, 30);
  assert.equal(advanceBudget("transcript", state, dayStart + 23 * hour), null);
  const tomorrow = advanceBudget("transcript", state, dayStart + day);
  assert.equal(tomorrow.dayCount, 1);
  assert.equal(tomorrow.count, 1);
});
test("video and narration have separate conservative quotas", () => {
  const video = advanceBudget("video", null, dayStart);
  assert.equal(advanceBudget("video", video, dayStart + 10), null);
  assert.ok(advanceBudget("speech", null, dayStart + 10));
  assert.equal(limits.video.day, 4);
  assert.equal(limits.speech.day, 20);
});
test("legacy hourly row fails closed until the next UTC day", () => {
  const legacy = { hour: Math.floor(dayStart / hour), count: 3 };
  assert.equal(advanceBudget("speech", legacy, dayStart + hour), null);
  assert.equal(advanceBudget("speech", legacy, dayStart + day).dayCount, 1);
});
test("server validates the full 25-second canonical PCM container", () => {
  const samples = new Float32Array(voiceSampleRate * maxVoiceSeconds);
  const encoded = encodeVoiceWav(samples);
  assert.equal(encoded.byteLength, 44 + samples.length * 2);
  assert.equal(validVoiceClip(encoded), true);
  assert.throws(() => encodeVoiceWav(new Float32Array(samples.length + 1)));
  assert.throws(() => encodeVoiceWav(new Float32Array(0)));
});
for (const [label, mutate] of [
  ["forged RIFF length", (v) => v.setUint32(4, 5, true)],
  ["wrong audio format", (v) => v.setUint16(20, 3, true)],
  ["wrong channel count", (v) => v.setUint16(22, 2, true)],
  ["wrong sample rate", (v) => v.setUint32(24, 8000, true)],
  ["wrong byte rate", (v) => v.setUint32(28, 1, true)],
  ["wrong block alignment", (v) => v.setUint16(32, 1, true)],
  ["wrong bit depth", (v) => v.setUint16(34, 8, true)],
  ["forged data length", (v) => v.setUint32(40, 400, true)],
]) {
  test("rejects " + label, () => {
    const clip = encodeVoiceWav(new Float32Array(100));
    mutate(new DataView(clip));
    assert.equal(validVoiceClip(clip), false);
  });
}
test("truncated, non-WAV and appended data are rejected", () => {
  const clip = encodeVoiceWav(new Float32Array(100));
  assert.equal(validVoiceClip(clip.slice(0, -1)), false);
  assert.equal(validVoiceClip(new ArrayBuffer(200)), false);
  const extra = new Uint8Array(clip.byteLength + 2);
  extra.set(new Uint8Array(clip));
  assert.equal(validVoiceClip(extra.buffer), false);
});
test("supported server languages are explicit", () => {
  for (const language of ["en", "ms", "zh"])
    assert.equal(supportsAssemblyLanguage(language), true);
  assert.equal(supportsAssemblyLanguage("yue"), false);
  assert.equal(supportsAssemblyLanguage("xx"), false);
});
