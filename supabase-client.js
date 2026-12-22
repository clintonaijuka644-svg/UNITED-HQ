
const SUPABASE_URL = "https://qmhhiggazbfekxspcogt.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_1fyQLrapatb2aoIUAbgNyw_SdNr3Bl2";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

window.uhqSupabase = supabaseClient;
