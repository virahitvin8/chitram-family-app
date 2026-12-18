import { createClient } from '@supabase/supabase-js';

// Uses environment variables when provided, falling back to the existing Chitram Supabase project
const DEFAULT_SUPABASE_URL = 'https://aorljuausaulfewubqze.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvcmxqdWF1c2F1bGZld3VicXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MDg4NDAsImV4cCI6MjA5NzM4NDg0MH0.qfWMarN-EREb2uOtZQwwAZWMvjyZyL1MNW_l9OtU9HQ';

export const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
export const supabaseKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient(supabaseUrl, supabaseKey);

export async function ensureAnonymousAuth(): Promise<string | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user?.id) {
      return sessionData.session.user.id;
    }
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) return null;
    return data.user?.id ?? null;
  } catch {
    return null;
  }
}
