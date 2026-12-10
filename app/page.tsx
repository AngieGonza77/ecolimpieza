'use client'

import { AppShell } from '@/components/app-shell'
import { LoginScreen } from '@/components/login-screen'
import { InactiveAccountError, useSession } from '@/lib/ecolimpieza/session'

function sessionNotice(error: Error | undefined): string | undefined {
  if (error instanceof InactiveAccountError) return 'Tu cuenta está inactiva. Pide a la jefa que la reactive.'
  if (error) return 'No pudimos verificar tu sesión. Intenta de nuevo.'
  return undefined
}

export default function Home() {
  const { data: profile, error, isLoading } = useSession()

  if (isLoading) {
    return (
      <main className="login-wrap" aria-busy="true">
        <p className="sr-only">Cargando…</p>
      </main>
    )
  }
  if (!profile) return <LoginScreen notice={sessionNotice(error)} />
  return <AppShell profile={profile} />
}
