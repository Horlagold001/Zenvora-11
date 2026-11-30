
const SUPABASE_URL = "https://sogmqokitufymixbpgus.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_LABhPXOSmxNYDTdWprWNCg_-jXRDE1i";

if (!window.supabase) {
    throw new Error("Supabase library has not loaded.");
}

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
console.log("Zenvora Supabase client:", window.supabaseClient);


