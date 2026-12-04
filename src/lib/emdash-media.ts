// Turns an EmDash image value into a URL and a CSS focus point.
export type EmImage = { id?: string; src?: string; alt?: string; width?: number; height?: number; focalX?: number; focalY?: number; meta?: Record<string, unknown> } | null | undefined;

export function imageUrl(img: EmImage): string | undefined {
  if (!img || typeof img !== 'object') return undefined;
  if (typeof img.src === 'string' && img.src) return img.src;
  const key = (typeof img.meta?.storageKey === 'string' && img.meta.storageKey) || img.id;
  return key ? `/_emdash/api/media/file/${key}` : undefined;
}

/** EmDash stores the focal point as 0–1 (or 0–100); CSS wants percentages. */
export function focus(img: EmImage): string | undefined {
  if (!img || img.focalX == null || img.focalY == null) return undefined;
  const pct = (v: number) => `${Math.round(v <= 1 ? v * 100 : v)}%`;
  return `${pct(img.focalX)} ${pct(img.focalY)}`;
}
