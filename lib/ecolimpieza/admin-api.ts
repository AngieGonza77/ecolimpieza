export type AdminApiPayload =
  | { action: 'create'; nombre: string; email: string; password: string }
  | { action: 'credentials'; targetId: string; email?: string; password?: string }
  | { action: 'profile'; targetId: string; nombre: string; rol: 'jefa' | 'vendedora'; activo: boolean }

export async function callAdminApi(payload: AdminApiPayload): Promise<void> {
  const response = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (response.ok) return

  const data = (await response.json().catch(() => ({}))) as { error?: string }
  throw new Error(data.error ?? 'No se pudo completar la acción. Intenta de nuevo.')
}
