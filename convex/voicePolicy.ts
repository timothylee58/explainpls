export const voiceSampleRate = 16000;
export const maxVoiceSeconds = 25;
const maxVoiceSamples = voiceSampleRate * maxVoiceSeconds;
const headerBytes = 44;

// Keep the provider-supported language choice distinct from the UI locale.
// Cantonese remains an explicitly experimental browser speech fallback.
export function supportsAssemblyLanguage(lang: string): boolean {
  return lang === "en" || lang === "ms" || lang === "zh";
}

function writeTag(view: DataView, offset: number, tag: string) {
  for (let i = 0; i < tag.length; i++)
    view.setUint8(offset + i, tag.charCodeAt(i));
}
function hasTag(view: DataView, offset: number, tag: string) {
  return Array.from(tag).every(
    (letter, i) => view.getUint8(offset + i) === letter.charCodeAt(0),
  );
}

// Canonical mono, 16 kHz, signed 16-bit PCM. Exact byte length gives the
// server an independently verifiable duration; a compressed blob cannot
// claim to be a short recording while containing hours of audio.
export function encodeVoiceWav(samples: Float32Array): ArrayBuffer {
  if (samples.length < 1 || samples.length > maxVoiceSamples)
    throw new Error("Recording must be between 0 and 25 seconds.");
  const bytes = new ArrayBuffer(headerBytes + samples.length * 2);
  const view = new DataView(bytes);
  writeTag(view, 0, "RIFF");
  view.setUint32(4, bytes.byteLength - 8, true);
  writeTag(view, 8, "WAVE");
  writeTag(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, voiceSampleRate, true);
  view.setUint32(28, voiceSampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeTag(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      headerBytes + i * 2,
      clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767),
      true,
    );
  }
  return bytes;
}

export function validVoiceClip(bytes: ArrayBuffer): boolean {
  if (
    bytes.byteLength <= headerBytes ||
    bytes.byteLength > headerBytes + maxVoiceSamples * 2 ||
    (bytes.byteLength - headerBytes) % 2 !== 0
  )
    return false;
  const v = new DataView(bytes);
  return (
    hasTag(v, 0, "RIFF") &&
    v.getUint32(4, true) === bytes.byteLength - 8 &&
    hasTag(v, 8, "WAVE") &&
    hasTag(v, 12, "fmt ") &&
    v.getUint32(16, true) === 16 &&
    v.getUint16(20, true) === 1 &&
    v.getUint16(22, true) === 1 &&
    v.getUint32(24, true) === voiceSampleRate &&
    v.getUint32(28, true) === voiceSampleRate * 2 &&
    v.getUint16(32, true) === 2 &&
    v.getUint16(34, true) === 16 &&
    hasTag(v, 36, "data") &&
    v.getUint32(40, true) === bytes.byteLength - headerBytes
  );
}
