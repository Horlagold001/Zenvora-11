const SUPABASE_URL = "https://dkkjxcpgctlnwosrlred.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Y3i4N3CDEcQLNHOLUJ3rXQ_9roABfUF";

if (!window.supabase) {
    throw new Error("Supabase library has not loaded.");
}

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Zenvora Staging Supabase client:", window.supabaseClient);

