// ClearPass Supabase Client Configuration
// 1. Create a project at https://supabase.com
// 2. Run database/schema.sql and database/seed.sql in the Supabase SQL Editor
// 3. Replace SUPABASE_URL and SUPABASE_ANON_KEY below with your Project Settings -> API values

const SUPABASE_URL = 'https://ccpvjrzxhowkggstwtud.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_o3-T0-mQDP4D8pWhEsAGCw_g2427fme';

let supabaseClient = null;

function isConfigured() {
  return !SUPABASE_URL.includes('YOUR_PROJECT_ID') && !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');
}

function getSupabase() {
  if (!isConfigured()) return null;
  if (!supabaseClient && window.supabase) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

window.ClearPassSupabase = {
  isConfigured,
  getSupabase,
  SUPABASE_URL
};
