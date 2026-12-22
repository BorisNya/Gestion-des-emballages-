import { createClient } from "@supabase/supabase-js";
import type { Database } from "../models/database";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://ufdgjsybzicmcgfsjaiv.supabase.co";
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_A6N08F8IVv6HyrFXMqH09Q_ZIgH7bJU";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient<Database>(supabaseUrl, supabaseKey);
