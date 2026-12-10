'use client'

import { useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { CONFIG_KEY, fetchConfiguracion } from '@/lib/ecolimpieza/admin-data'
import { saveConfiguracion, updateOwnName } from '@/lib/ecolimpieza/mutations'
import type { Profile } from '@/lib/ecolimpieza/types'

export function ConfiguracionView({ profile }: { profile: Profile }) {
  const { data, error } = useSWR(CONFIG_KEY, fetchConfiguracion)

  if (error) {
    return (
      <section className="panel">
        <p role="alert" className="form-error">No pudimos cargar la configuración.</p>
      </section>
    )
  }
  if (!data) {
    return (
      <section className="panel">
        <p className="muted-note">Cargando configuración…</p>
      </section>
    )
  }

  return (
    <>
      <NegocioForm key={`${data.nombre_negocio}-${data.descuento_envase}`} nombreNegocio={data.nombre_negocio} descuentoEnvase={data.descuento_envase} />
      <NombreForm key={profile.nombre_completo} profileId={profile.id} nombreActual={profile.nombre_completo} />
    </>
  )
}

function NegocioForm({ nombreNegocio, descuentoEnvase }: { nombreNegocio: string; descuentoEnvase: number }) {
  const [nombre, setNombre] = useState(nombreNegocio)
  const [descuento, setDescuento] = useState(String(descuentoEnvase))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    const descuentoNumero = Number(descuento)
    if (nombre.trim().length < 2) {
      setError('El nombre del negocio debe tener al menos 2 caracteres.')
      return
    }
    if (descuento.trim() === '' || !Number.isFinite(descuentoNumero) || descuentoNumero < 0) {
      setError('El descuento por envase debe ser 0 o más.')
      return
    }
    setSaving(true)
    try {
      await saveConfiguracion({ nombreNegocio: nombre.trim(), descuentoEnvase: descuentoNumero })
      setMessage('Configuración guardada.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar la configuración.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="negocio-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="negocio-title">Negocio</h2>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Nombre del negocio
            <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} />
          </label>
          <label className="form-field">
            Descuento por envase devuelto
            <input type="number" min="0" step="1" className="eco-input" value={descuento} onChange={(event) => setDescuento(event.target.value)} />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar negocio'}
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

function NombreForm({ profileId, nombreActual }: { profileId: string; nombreActual: string }) {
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
    } catch {
      setError('No se pudo actualizar tu nombre.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="mi-nombre-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="mi-nombre-title">Mi nombre</h2>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Nombre completo
            <input className="eco-input" value={nombre} onChange={(event) => setNombre(event.target.value)} />
          </label>
        </div>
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
    </section>
  )
}
