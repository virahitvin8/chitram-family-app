import { createClient } from '@supabase/supabase-js';

// Supabase project: aorljuausaulfewubqze
const supabaseUrl = 'https://aorljuausaulfewubqze.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvcmxqdWF1c2F1bGZld3VicXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MDg4NDAsImV4cCI6MjA5NzM4NDg0MH0.qfWMarN-EREb2uOtZQwwAZWMvjyZyL1MNW_l9OtU9HQ';

export const supabase = createClient(supabaseUrl, supabaseKey);
