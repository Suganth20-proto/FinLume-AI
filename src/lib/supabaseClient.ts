import { createClient } from "@supabase/supabase-js";

// Get the Supabase URL and Key from your .env file
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Error checking
if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase URL or Publishable Key in .env file. Check root .env file.");
}

// Create and export the Supabase client
export const supabase = createClient(supabaseUrl, supabaseKey);