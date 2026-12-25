// P0 release safety: cloud-generated excerpts are not independent evidence.
// Keep both cloud letter reading and cloud follow-up answers disabled
// until verified against independently extracted source text.
export function cloudReadingEnabled(): boolean {
  return false;
}

export function assertCloudReadingEnabled(): void {
  if (!cloudReadingEnabled()) {
    throw new Error(
      "Cloud letter reading is disabled. Use the on-device reader.",
    );
  }
}
