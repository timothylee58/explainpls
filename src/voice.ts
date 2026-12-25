import {
  encodeVoiceWav,
  maxVoiceSeconds,
  voiceSampleRate,
} from "../convex/voicePolicy";

// Normalise browser-specific WebM/MP4 microphone recordings before sending.
// Clip only a small encoder-padding overshoot, never a long recording.
export async function encodeRecordedVoice(blob: Blob): Promise<ArrayBuffer> {
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    if (!audio.duration || audio.duration > maxVoiceSeconds + 1)
      throw new Error("Recording is too long or empty.");
    const frames = Math.min(
      Math.floor(audio.duration * voiceSampleRate),
      voiceSampleRate * maxVoiceSeconds,
    );
    if (frames < 1) throw new Error("Recording is empty.");
    const offline = new OfflineAudioContext(1, frames, voiceSampleRate);
    const buffer = offline.createBufferSource();
    buffer.buffer = audio;
    buffer.connect(offline.destination);
    buffer.start(0);
    const rendered = await offline.startRendering();
    return encodeVoiceWav(rendered.getChannelData(0));
  } finally {
    await context.close().catch(() => undefined);
  }
}
