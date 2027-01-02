import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

const memory = new Map<string, string>()

const storage = {
  getItem(key: string) {
    if (typeof window === 'undefined') return null
    if (localStorage.getItem('mamdouh-remember') === '0') return memory.get(key) ?? null
    return localStorage.getItem(key)
  },
  setItem(key: string, value: string) {
    if (typeof window === 'undefined') return
    if (localStorage.getItem('mamdouh-remember') === '0') {
      memory.set(key, value)
      localStorage.removeItem(key)
      return
    }
    memory.delete(key)
    localStorage.setItem(key, value)
  },
  removeItem(key: string) {
    memory.delete(key)
    if (typeof window === 'undefined') return
    localStorage.removeItem(key)
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage,
  },
})
