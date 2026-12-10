'use client'

import { useEffect, useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { X } from 'lucide-react'
import { updateOwnName } from '@/lib/ecolimpieza/mutations'
import type { Profile } from '@/lib/ecolimpieza/types'
import { createClient } from '@/lib/supabase/client'

const ACCOUNT_KEY = 'ecolimpieza:account-email'
const MIN_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function fetchAccountEmail(): Promise<string> {
  const { data, error } = await createClient().auth.getUser()
  if (error) throw error
  return data.user?.email ?? ''
}

function cargoLabel(rol: Profile['rol']): string {
  return rol === 'jefa' ? 'Jefa / Administradora' : 'Vendedora'
}

export function ProfileDialog({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const { data: email, error: emailError } = useSWR(ACCOUNT_KEY, fetchAccountEmail)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-backdrop" aria-label="Cerrar perfil" onClick={onClose} />
      <section className="sheet profile-sheet" role="dialog" aria-modal="true" aria-labelledby="perfil-title">
        <div className="sheet-head">
          <h2 id="perfil-title">Mi perfil</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar perfil" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <p className="muted-note">
          Cargo: <b>{cargoLabel(profile.rol)}</b>
        </p>
        <p className="muted-note">
          Correo actual: <b>{email ?? (emailError ? 'No disponible' : 'Cargando…')}</b>
        </p>

        <NameForm key={profile.nombre_completo} profileId={profile.id} nombreActual={profile.nombre_completo} />
        <AccountForm currentEmail={email ?? ''} />
      </section>
    </div>
  )
}

function NameForm({ profileId, nombreActual }: { profileId: string; nombreActual: string }) {
  const [nombre, setNombre] = useState(nombreActual)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (nombre.trim().length < 2 || nombre.trim().length > 100) {
      setError('Tu nombre debe tener entre 2 y 100 caracteres.')
      return
    }
    setSaving(true)
    try {
      await updateOwnName(profileId, nombre.trim())
      setMessage('Nombre actualizado.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo actualizar tu nombre.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      <h3>Nombre completo</h3>
      <label className="form-field">
        Nombre
        <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} />
      </label>
      <div className="form-actions">
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar nombre'}
        </button>
      </div>
      {message && <p className="muted-note">{message}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  )
}

function AccountForm({ currentEmail }: { currentEmail: string }) {
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    const attributes: { email?: string; password?: string } = {}
    const emailNuevo = newEmail.trim()

    if (emailNuevo && emailNuevo !== currentEmail) {
      if (!EMAIL_PATTERN.test(emailNuevo)) {
        setError('Escribe un correo electrónico válido.')
        return
      }
      attributes.email = emailNuevo
    }
    if (password) {
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(`La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
        return
      }
      if (password !== confirm) {
        setError('La confirmación no coincide con la nueva contraseña.')
        return
      }
      attributes.password = password
    }
    if (Object.keys(attributes).length === 0) {
      setMessage('No hay cambios para guardar.')
      return
    }

    setSaving(true)
    const { error: updateError } = await createClient().auth.updateUser(attributes)
    setSaving(false)
    if (updateError) {
      setError('No se pudo actualizar la cuenta. Revisa los datos e intenta de nuevo.')
      return
    }
    setMessage(
      attributes.email
        ? 'Te enviamos un enlace de confirmación al nuevo correo. El cambio se completa al confirmarlo.'
        : 'Contraseña actualizada.',
    )
    setPassword('')
    setConfirm('')
    setNewEmail('')
  }

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      <h3>Cuenta</h3>
      <label className="form-field">
        Nuevo correo electrónico (opcional)
        <input
          type="email"
          className="eco-input"
          placeholder={currentEmail || 'tu@correo.com'}
          value={newEmail}
          onChange={(event) => setNewEmail(event.target.value)}
        />
      </label>
      <label className="form-field">
        Nueva contraseña (opcional)
        <input
          type="password"
          className="eco-input"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      <label className="form-field">
        Confirmar nueva contraseña
        <input
          type="password"
          className="eco-input"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
      </label>
      <div className="form-actions">
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? 'Actualizando…' : 'Actualizar cuenta'}
        </button>
      </div>
      {message && <p className="muted-note">{message}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  )
}
