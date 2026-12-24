import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import { useEffect, useState } from "react";
export { api };
export const client = import.meta.env.VITE_CONVEX_URL
  ? new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL)
  : undefined;
export function useServices() {
  const [services, set] = useState({
    ai: false,
    mic: false,
    speech: false,
    video: false,
  });
  useEffect(() => {
    void client
      ?.query(api.letters.capabilities)
      .then(set)
      .catch(() => {});
  }, []);
  return services;
}
export type Services = ReturnType<typeof useServices>;

export async function jpeg(file: File) {
  if (
    !/^image\/(png|jpeg|webp|hei[cf])$/i.test(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error();
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const c = document.createElement("canvas");
    const scale = Math.min(1, 2150 / Math.max(img.width, img.height));
    c.width = img.width * scale;
    c.height = img.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.89);
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
export async function readHere(photo: string, progress: (n: number) => void) {
  const { createWorker, OEM } = await import("tesseract.js");
  const base = location.origin + "/reader";
  const worker = await createWorker(["eng", "msa"], OEM.LSTM_ONLY, {
    workerPath: base + "/worker.min.js",
    corePath: base + "/tesseract-core-lstm.wasm.js",
    langPath: base,
    logger: (msg) => {
      if (msg.status === "recognizing text")
        progress(Math.round(msg.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(photo);
    if (data.confidence < 45 || data.text.replace(/[^a-z]/gi, "").length < 28)
      throw Error();
    return data.text.trim().slice(0, 10000);
  } finally {
    await worker.terminate();
  }
}
