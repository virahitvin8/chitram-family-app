const ADMIN_HASH_KEY = 'fp_admin_password_hash';
// SHA-256 of 'fp-admin:FamilyPlayer#2026' (default admin password, changeable inside Admin Dashboard)
const DEFAULT_ADMIN_HASH = 'b34e99a38612fd1f8dd8168c2471add70111b85581266229a53a5703e63abc2b';

export async function hashAdminPassword(password: string): Promise<string> {
  const input = `fp-admin:${password.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const stored = localStorage.getItem(ADMIN_HASH_KEY) || DEFAULT_ADMIN_HASH;
  const candidate = await hashAdminPassword(password);
  return candidate === stored;
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  const hashed = await hashAdminPassword(newPassword);
  localStorage.setItem(ADMIN_HASH_KEY, hashed);
}

export function resetAdminPasswordToDefault(): void {
  localStorage.removeItem(ADMIN_HASH_KEY);
}
