'use client'

import { useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { callAdminApi } from '@/lib/ecolimpieza/admin-api'
import { USUARIOS_KEY, fetchUsuarios, type UsuarioPerfil } from '@/lib/ecolimpieza/admin-data'
import type { Profile, Rol } from '@/lib/ecolimpieza/types'

const MIN_PASSWORD_LENGTH = 8

export function UsuariosView({ profile }: { profile: Profile }) {
  const { data, error, mutate } = useSWR(USUARIOS_KEY, fetchUsuarios)

  return (
    <>
      <CrearVendedoraForm onCreated={() => mutate()} />

      <section className="panel" aria-labelledby="usuarios-title" style={{ marginTop: 20 }}>
        <div className="panel-title">
          <h2 id="usuarios-title">Usuarios</h2>
          {data && <span>{data.length} perfiles</span>}
        </div>
        {error && (
          <p role="alert" className="form-error">
            No pudimos cargar los usuarios. Intenta de nuevo.
          </p>
        )}
        {!data && !error && <p className="muted-note">Cargando usuarios…</p>}
        {data && (
          <ul className="product-list">
            {data.map((usuario) => (
              <UsuarioRow key={usuario.id} usuario={usuario} esPropio={usuario.id === profile.id} onChanged={() => mutate()} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function CrearVendedoraForm({ onCreated }: { onCreated: () => void }) {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`La contraseña inicial debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }
    setSaving(true)
    try {
      await callAdminApi({ action: 'create', nombre, email, password })
      setMessage('Vendedora creada. Compártele su correo y contraseña inicial de forma segura.')
      setNombre('')
      setEmail('')
      setPassword('')
      onCreated()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo crear la vendedora.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="nueva-vendedora-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="nueva-vendedora-title">Nueva vendedora</h2>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Nombre completo
            <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} required />
          </label>
          <label className="form-field">
            Correo
            <input type="email" className="eco-input" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="form-field">
            Contraseña inicial
            <input
              type="password"
              className="eco-input"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Creando…' : 'Crear vendedora'}
          </button>
        </div>
        {message && <p className="muted-note">{message}</p>}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

function UsuarioRow({ usuario, esPropio, onChanged }: { usuario: UsuarioPerfil; esPropio: boolean; onChanged: () => void }) {
  const [nombre, setNombre] = useState(usuario.nombre_completo)
  const [rol, setRol] = useState<Rol>(usuario.rol)
  const [activo, setActivo] = useState(usuario.activo)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSave() {
    setError('')
    setMessage('')
    if (nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.')
      return
    }
    setSaving(true)
    try {
      await callAdminApi({ action: 'profile', targetId: usuario.id, nombre: nombre.trim(), rol, activo })
      setMessage('Cambios guardados.')
      onChanged()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar el usuario.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="product-row">
      <div className="form-grid">
        <label className="form-field">
          Nombre completo
          <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} />
        </label>
        <label className="form-field">
          Rol
          <select className="eco-select" value={rol} disabled={esPropio} onChange={(event) => setRol(event.target.value as Rol)}>
            <option value="jefa">Jefa</option>
            <option value="vendedora">Vendedora</option>
          </select>
        </label>
        <label className="form-field">
          <span>Cuenta activa</span>
          <input type="checkbox" checked={activo} disabled={esPropio} onChange={(event) => setActivo(event.target.checked)} />
        </label>
      </div>
      {esPropio && <p className="muted-note">Tu cuenta de jefa no puede cambiar de rol ni desactivarse. Cambia tus datos en Mi perfil.</p>}
      <div className="form-actions">
        <button type="button" className="primary-btn" disabled={saving} onClick={handleSave}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {!esPropio && <CredentialsForm usuario={usuario} onChanged={onChanged} />}
      {message && <p className="muted-note">{message}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </li>
  )
}

function CredentialsForm({ usuario, onChanged }: { usuario: UsuarioPerfil; onChanged: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!email.trim() && !password) {
      setError('Escribe un correo nuevo o una contraseña nueva.')
      return
    }
    setSaving(true)
    try {
      await callAdminApi({
        action: 'credentials',
        targetId: usuario.id,
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(password ? { password } : {}),
      })
      setMessage('Acceso actualizado.')
      setEmail('')
      setPassword('')
      onChanged()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo actualizar el acceso.')
    } finally {
      setSaving(false)
    }
  }

  if (!abierto) {
    return (
      <div className="form-actions">
        <button type="button" className="ghost-btn" onClick={() => setAbierto(true)}>
          Cambiar correo o contraseña
        </button>
      </div>
    )
  }

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="form-field">
          Nuevo correo (opcional)
          <input type="email" className="eco-input" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="form-field">
          Nueva contraseña (opcional)
          <input type="password" className="eco-input" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
      </div>
      <div className="form-actions">
        <button type="button" className="ghost-btn" onClick={() => setAbierto(false)}>
          Cerrar
        </button>
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? 'Actualizando…' : 'Actualizar acceso'}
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
