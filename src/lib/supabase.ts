import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://aorljuausaulfewubqze.supabase.co';
const supabaseKey = 'sb_publishable_nXtsv8zJlQHhnH_5FsSFwQ_RIP-kMLy';

export const supabase = createClient(supabaseUrl, supabaseKey);
