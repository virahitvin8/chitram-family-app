import type { AgeBracket } from '../types/profile';

const SCREEN_TIME_KEY = 'fp_screen_time_v1';

interface ScreenTimeRecord {
  date: string; // YYYY-MM-DD
  minutesByBracket: Record<string, number>;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadRecord(): ScreenTimeRecord {
  const today = todayStr();
  try {
    const raw = localStorage.getItem(SCREEN_TIME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ScreenTimeRecord;
      if (parsed.date === today) return parsed;
    }
  } catch {}
  return { date: today, minutesByBracket: {} };
}

export function getTodayMinutes(bracket: AgeBracket): number {
  const rec = loadRecord();
  return rec.minutesByBracket[bracket] || 0;
}

export function incrementTodayMinutes(bracket: AgeBracket, deltaMinutes = 1): number {
  const rec = loadRecord();
  const next = (rec.minutesByBracket[bracket] || 0) + deltaMinutes;
  rec.minutesByBracket[bracket] = next;
  localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(rec));
  return next;
}

export function resetTodayMinutes(bracket: AgeBracket): void {
  const rec = loadRecord();
  rec.minutesByBracket[bracket] = 0;
  localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(rec));
}
