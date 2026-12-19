const ONBOARDING_KEY = 'fp_user_onboarded_v1';

export function isUserOnboarded(): boolean {
  return Boolean(localStorage.getItem(ONBOARDING_KEY) && localStorage.getItem('chitram_user')?.trim());
}

export function markUserOnboarded(name: string): void {
  localStorage.setItem(ONBOARDING_KEY, '1');
  localStorage.setItem('chitram_user', name.trim());
  localStorage.setItem('fp_profile_picker_seen', '1');
}
