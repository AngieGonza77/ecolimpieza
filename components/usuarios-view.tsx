'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { USUARIOS_KEY, fetchUsuarios, type UsuarioPerfil } from '@/lib/ecolimpieza/admin-data'
import { updateUsuario } from '@/lib/ecolimpieza/mutations'
import type { Profile, Rol } from '@/lib/ecolimpieza/types'

export function UsuariosView({ profile }: { profile: Profile }) {
  const { data, error } = useSWR(USUARIOS_KEY, fetchUsuarios)

  return (
    <>
      <section className="panel" aria-labelledby="alta-usuarios-title">
        <div className="panel-title">
          <h2 id="alta-usuarios-title">Dar de alta una nueva empleada</h2>
        </div>
        <p className="muted-note">
          Crea su cuenta con correo y contraseña desde Supabase Auth. Su perfil se crea automáticamente y aparecerá en esta lista para asignarle su rol.
        </p>
      </section>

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
              <UsuarioRow key={usuario.id} usuario={usuario} esPropio={usuario.id === profile.id} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function UsuarioRow({ usuario, esPropio }: { usuario: UsuarioPerfil; esPropio: boolean }) {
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
      await updateUsuario({ targetId: usuario.id, nombre: nombre.trim(), rol, activo })
      setMessage('Cambios guardados.')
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
      {esPropio && <p className="muted-note">Tu propia cuenta de jefa no puede cambiar de rol ni desactivarse.</p>}
      <div className="form-actions">
        <button type="button" className="primary-btn" disabled={saving} onClick={handleSave}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
      {message && <p className="muted-note">{message}</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </li>
  )
}
