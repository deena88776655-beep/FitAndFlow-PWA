import { createClient } from '@supabase/supabase-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Only the publishable key is accepted here. Secret/service-role keys must only
// be used by a trusted server-side function, never by this browser application.
export const supabase =
  projectUrl && publishableKey?.startsWith('sb_publishable_')
    ? createClient(projectUrl, publishableKey)
    : null;

export const isSupabaseConfigured = supabase !== null;
