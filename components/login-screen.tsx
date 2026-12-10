'use client'

import { useState, type FormEvent } from 'react'
import { refreshSession } from '@/lib/ecolimpieza/session'
import { createClient } from '@/lib/supabase/client'

export function LoginScreen({ notice }: { notice?: string }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const form = new FormData(event.currentTarget)
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    if (signInError) {
      setError('Correo o contraseña incorrectos.')
      setLoading(false)
      return
    }
    await refreshSession()
    setLoading(false)
  }

  const message = error || notice

  return (
    <main className="login-wrap">
      <section className="login-visual">
        <div>
          <p className="eyebrow" style={{ color: '#b9e566' }}>GESTIÓN CONSCIENTE</p>
          <h1>Orden para crecer, limpieza para avanzar.</h1>
          <p>Administra tu negocio desde un solo lugar, con la claridad que necesitas para tomar mejores decisiones.</p>
        </div>
      </section>
      <section className="login-card">
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-logo">
            <div className="brand-mark">e</div>
            <strong style={{ fontFamily: 'Space Grotesk', fontSize: 20 }}>
              Eco<span style={{ color: 'var(--blue)' }}>limpieza</span>
            </strong>
          </div>
          <h2>Bienvenida de vuelta</h2>
          <p className="sub">Ingresa a tu espacio de gestión.</p>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input id="email" name="email" type="email" placeholder="tu@correo.com" required />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input id="password" name="password" type="password" placeholder="Ingresa tu contraseña" required />
          </div>
          {message && (
            <p role="alert" style={{ color: '#c44747', fontSize: 12, margin: '-3px 0 12px' }}>
              {message}
            </p>
          )}
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? 'Comprobando…' : 'Iniciar sesión'}
          </button>
          <p className="login-foot">Acceso seguro con Supabase</p>
        </form>
      </section>
    </main>
  )
}
