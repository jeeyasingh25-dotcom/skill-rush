import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = supabaseUrl && supabaseAnonKey && supabaseUrl !== 'https://your-project.supabase.co'
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export async function signUpWithEmail({ email, password, metadata }) {
  if (!supabase) {
    return { data: { user: { email } }, error: null }
  }

  return supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  })
}

export async function signInWithEmail({ email, password }) {
  if (!supabase) {
    return { data: { user: { email } }, error: null }
  }

  return supabase.auth.signInWithPassword({ email, password })
}

export async function saveUserScore({ userId, username, game, score, difficulty }) {
  if (!supabase) {
    return { data: null, error: null }
  }

  return supabase.from('game_scores').insert({
    user_id: userId,
    username,
    game,
    score,
    difficulty,
  })
}
