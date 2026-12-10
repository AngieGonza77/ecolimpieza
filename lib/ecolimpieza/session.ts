import useSWR, { mutate } from 'swr'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from './types'

export const SESSION_KEY = 'ecolimpieza:session'

export class InactiveAccountError extends Error {
  constructor() {
    super('inactive_account')
    this.name = 'InactiveAccountError'
  }
}

export async function fetchSession(): Promise<Profile | null> {
  const supabase = createClient()
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (!userData.user) return null
  if (userError) throw userError

  const { data, error } = await supabase
    .from('profiles')
    .select('id,nombre_completo,rol,activo')
    .eq('id', userData.user.id)
    .limit(1)
  if (error) throw error

  const profile = (data as Profile[] | null)?.[0]
  if (!profile || !profile.activo) {
    await supabase.auth.signOut()
    throw new InactiveAccountError()
  }
  return profile
}

export function useSession() {
  return useSWR<Profile | null, Error>(SESSION_KEY, fetchSession, { revalidateOnFocus: false })
}

export function refreshSession() {
  return mutate(SESSION_KEY)
}

export async function signOut() {
  await createClient().auth.signOut()
  await mutate(SESSION_KEY, null, { revalidate: false })
}
