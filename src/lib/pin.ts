const PIN_STORAGE_KEY = 'fp_parent_pin_hash';

export async function hashPin(pin: string): Promise<string> {
  const normalized = pin.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`familyplayer:${normalized}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if crypto.subtle unavailable in non-secure context
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export function hasParentPin(): boolean {
  return Boolean(localStorage.getItem(PIN_STORAGE_KEY));
}

export async function saveParentPin(pin: string): Promise<void> {
  const hashed = await hashPin(pin);
  localStorage.setItem(PIN_STORAGE_KEY, hashed);
}

export async function verifyParentPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_STORAGE_KEY);
  if (!stored) return true; // No PIN configured yet
  const hashed = await hashPin(pin);
  return hashed === stored;
}

export function clearParentPin(): void {
  localStorage.removeItem(PIN_STORAGE_KEY);
}
