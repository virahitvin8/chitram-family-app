const DEVICE_PIN_HASH_KEY = 'fp_device_admin_pin_hash';

export async function hashDevicePin(pin: string): Promise<string> {
  const input = `fp-device-pin:${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}

export function hasCustomDevicePin(): boolean {
  try {
    return !!localStorage.getItem(DEVICE_PIN_HASH_KEY);
  } catch {
    return false;
  }
}

export async function verifyDevicePin(pin: string): Promise<boolean> {
  try {
    const stored = localStorage.getItem(DEVICE_PIN_HASH_KEY);
    if (!stored) return false;
    const candidate = await hashDevicePin(pin);
    return candidate === stored;
  } catch {
    return false;
  }
}

export async function setCustomDevicePin(newPin: string): Promise<void> {
  const hashed = await hashDevicePin(newPin);
  localStorage.setItem(DEVICE_PIN_HASH_KEY, hashed);
}

export function clearCustomDevicePin(): void {
  localStorage.removeItem(DEVICE_PIN_HASH_KEY);
}
