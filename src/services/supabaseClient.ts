import { createClient } from "@supabase/supabase-js";
import type { Database } from "../models/database";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://fchcrdwvsihgebvhmxpp.supabase.co";
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_RQUAicTWGL9g_ncvWJQUhA_Z0XUDdaT";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = createClient<Database>(supabaseUrl, supabaseKey);
