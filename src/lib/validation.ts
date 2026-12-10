export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  fullNameMin: 2,
  fullNameMax: 80,
  emailMax: 180,
  bioMax: 800,
  locationMax: 120,
  stateMax: 80,
  shortIntroMin: 10,
  shortIntroMax: 260,
  aboutMin: 20,
  aboutMax: 2000,
  expTitleMin: 4,
  expTitleMax: 120,
  expDescMin: 20,
  expDescMax: 2500,
  meetingMax: 180,
  durationMax: 60,
  safetyMax: 1000,
  bookingMsgMin: 2,
  bookingMsgMax: 1000,
  chatTextMin: 1,
  chatTextMax: 1500,
  reviewFeedbackMin: 10,
  reviewFeedbackMax: 1200,
  reportDetailsMin: 10,
  reportDetailsMax: 1000,
} as const;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.idMax);
  return cleaned || `id_${Date.now()}`;
}

export function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= BLUEPRINT_LIMITS.idMax && ID_PATTERN.test(id);
}

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function sanitizeStringArray(items: string[], maxItems: number, maxItemLen: number): string[] {
  return items
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= BLUEPRINT_LIMITS.emailMax;
}

export function sanitizeImageUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('svg://')) {
    return trimmed.slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed.slice(0, 500);
    }
  } catch {
    return undefined;
  }
  return undefined;
}
