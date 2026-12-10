'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import useSWR from 'swr'
import { GastoList } from '@/components/gasto-list'
import { isCajaOperational } from '@/lib/ecolimpieza/caja'
import { CAJA_KEY, fetchCajaData } from '@/lib/ecolimpieza/data'
import { registerGasto } from '@/lib/ecolimpieza/mutations'
import type { Profile } from '@/lib/ecolimpieza/types'
import { subirComprobante } from '@/lib/ecolimpieza/uploads'

export function GastoView({ profile }: { profile: Profile }) {
  const { data, error } = useSWR(CAJA_KEY, fetchCajaData)

  if (error) {
    return (
      <section className="panel">
        <p role="alert" className="form-error">No pudimos cargar los gastos. Intenta de nuevo.</p>
      </section>
    )
  }
  if (!data) {
    return (
      <section className="panel">
        <p className="muted-note">Cargando gastos…</p>
      </section>
    )
  }
  if (!isCajaOperational(data.caja)) {
    return (
      <section className="panel">
        <div className="empty-state">
          <h3>No hay caja abierta</h3>
          <p>Abre la caja del día en Caja y cierres para registrar gastos.</p>
        </div>
      </section>
    )
  }

  return (
    <>
      <GastoForm cajaId={data.caja.id} profileId={profile.id} />
      <section className="panel" aria-labelledby="gastos-dia-title">
        <div className="panel-title">
          <h2 id="gastos-dia-title">Gastos de la caja</h2>
        </div>
        <GastoList gastos={data.gastos} isJefa={profile.rol === 'jefa'} />
      </section>
    </>
  )
}

function GastoForm({ cajaId, profileId }: { cajaId: string; profileId: string }) {
  const [concepto, setConcepto] = useState('')
  const [valor, setValor] = useState('')
  const [autorizadoPor, setAutorizadoPor] = useState('Jefa - WhatsApp')
  const [constancia, setConstancia] = useState('')
  const [recibo, setRecibo] = useState<File | null>(null)
  const [reciboKey, setReciboKey] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function handleRecibo(event: ChangeEvent<HTMLInputElement>) {
    setRecibo(event.target.files?.[0] ?? null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const valorNumero = Number(valor)
    if (concepto.trim().length < 2) return setError('El concepto debe tener al menos 2 caracteres.')
    if (valor.trim() === '' || !Number.isFinite(valorNumero) || valorNumero <= 0) return setError('El valor debe ser mayor que cero.')
    if (autorizadoPor.trim().length < 2) return setError('Indica quién autorizó el gasto.')

    setSaving(true)
    try {
      const comprobanteUrl = recibo ? await subirComprobante(recibo, 'gastos') : null
      await registerGasto({
        cajaId,
        profileId,
        concepto: concepto.trim(),
        valor: valorNumero,
        autorizadoPor: autorizadoPor.trim(),
        constancia: constancia.trim() || null,
        comprobanteUrl,
      })
      setConcepto('')
      setValor('')
      setConstancia('')
      setRecibo(null)
      setReciboKey((current) => current + 1)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo registrar el gasto. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="panel form-panel" aria-labelledby="registrar-gasto-title">
      <form onSubmit={handleSubmit}>
        <div className="panel-title">
          <h2 id="registrar-gasto-title">Registrar gasto</h2>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Concepto
            <input className="eco-input" value={concepto} onChange={(event) => setConcepto(event.target.value)} required />
          </label>
          <label className="form-field">
            Valor
            <input type="number" min="1" step="1" className="eco-input" value={valor} onChange={(event) => setValor(event.target.value)} required />
          </label>
          <label className="form-field">
            Autorizado por
            <input className="eco-input" value={autorizadoPor} onChange={(event) => setAutorizadoPor(event.target.value)} required />
          </label>
          <label className="form-field">
            Constancia de autorización (opcional)
            <input className="eco-input" value={constancia} onChange={(event) => setConstancia(event.target.value)} />
          </label>
          <div className="form-field imagen-field">
            <span>Foto de factura o recibo (opcional)</span>
            <div className="imagen-actions">
              <label className="ghost-btn file-btn">
                {recibo ? `Recibo: ${recibo.name}` : 'Adjuntar foto de factura o recibo'}
                <input
                  key={reciboKey}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  disabled={saving}
                  onChange={handleRecibo}
                />
              </label>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Registrando…' : 'Registrar gasto'}
          </button>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}
