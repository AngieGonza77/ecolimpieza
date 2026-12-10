'use client'

import { useState, type ChangeEvent } from 'react'
import { subirComprobante } from '@/lib/ecolimpieza/uploads'

export function ImagenField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setSubiendo(true)
    try {
      onChange(await subirComprobante(file, 'productos'))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo subir la imagen.')
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div className="form-field imagen-field">
      <span>Foto del producto</span>
      {value && <img src={value} alt="Vista previa de la foto del producto" className="imagen-preview" />}
      <div className="imagen-actions">
        <label className="ghost-btn file-btn">
          {subiendo ? 'Subiendo…' : 'Subir foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={subiendo} onChange={handleFile} />
        </label>
      </div>
      <label className="form-field">
        O pega la URL de la foto (opcional)
        <input type="url" className="eco-input" placeholder="https://..." value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
