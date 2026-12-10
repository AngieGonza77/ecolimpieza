import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'

const MIN_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const BAN_FOREVER = '876000h'

type AdminPayload =
  | { action: 'create'; nombre: string; email: string; password: string }
  | { action: 'credentials'; targetId: string; email?: string; password?: string }
  | { action: 'profile'; targetId: string; nombre: string; rol: 'jefa' | 'vendedora'; activo: boolean }

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

async function requireJefa() {
  const cookieStore = await cookies()
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options)
        } catch {
          // Las cookies no se pueden escribir en este contexto; la sesión sigue validándose en cada llamada.
        }
      },
    },
  })

  const { data: userData } = await supabase.auth.getUser()
  if (!userData.user) return { error: fail('Tu sesión no es válida. Vuelve a iniciar sesión.', 401) }

  const { data: perfil } = await supabase
    .from('profiles')
    .select('id,rol,activo')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (!perfil || !perfil.activo || perfil.rol !== 'jefa') {
    return { error: fail('Solo la jefa puede administrar usuarios.', 403) }
  }

  return { supabase, userId: userData.user.id }
}

function adminClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function POST(request: Request) {
  const auth = await requireJefa()
  if ('error' in auth) return auth.error

  const body = (await request.json().catch(() => null)) as AdminPayload | null
  if (!body) return fail('Solicitud inválida.', 400)

  const admin = adminClient()

  if (body.action === 'create') {
    const nombre = body.nombre?.trim() ?? ''
    const email = body.email?.trim().toLowerCase() ?? ''
    if (nombre.length < 2 || nombre.length > 100) return fail('El nombre debe tener entre 2 y 100 caracteres.', 400)
    if (!EMAIL_PATTERN.test(email)) return fail('Escribe un correo electrónico válido.', 400)
    if ((body.password ?? '').length < MIN_PASSWORD_LENGTH) {
      return fail(`La contraseña inicial debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`, 400)
    }

    const { error } = await admin.auth.admin.createUser({
      email,
      password: body.password,
      email_confirm: true,
      user_metadata: { nombre_completo: nombre, nombre_usuario: email.split('@')[0] },
    })
    if (error) return fail('No se pudo crear la cuenta. Revisa si el correo ya está registrado.', 400)
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'credentials') {
    if (body.targetId === auth.userId) return fail('Para tu propia cuenta usa Mi perfil.', 400)

    const attributes: { email?: string; password?: string; email_confirm?: boolean } = {}
    const email = body.email?.trim().toLowerCase() ?? ''
    if (email) {
      if (!EMAIL_PATTERN.test(email)) return fail('Escribe un correo electrónico válido.', 400)
      attributes.email = email
      attributes.email_confirm = true
    }
    if (body.password) {
      if (body.password.length < MIN_PASSWORD_LENGTH) {
        return fail(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`, 400)
      }
      attributes.password = body.password
    }
    if (Object.keys(attributes).length === 0) return fail('No hay cambios para guardar.', 400)

    const { error } = await admin.auth.admin.updateUserById(body.targetId, attributes)
    if (error) return fail('No se pudo actualizar el acceso de la cuenta.', 400)
    return NextResponse.json({ ok: true })
  }

  if (body.action === 'profile') {
    const nombre = body.nombre?.trim() ?? ''
    if (nombre.length < 2 || nombre.length > 100) return fail('El nombre debe tener entre 2 y 100 caracteres.', 400)
    if (body.targetId === auth.userId && (!body.activo || body.rol !== 'jefa')) {
      return fail('No puedes desactivar tu cuenta ni quitarte el rol de jefa.', 400)
    }

    const { error: profileError } = await auth.supabase.rpc('eco_admin_actualizar_usuario', {
      p_target_id: body.targetId,
      p_nombre_completo: nombre,
      p_rol: body.rol,
      p_activo: body.activo,
    })
    if (profileError) return fail(profileError.message, 400)

    const { error: accessError } = await admin.auth.admin.updateUserById(body.targetId, {
      ban_duration: body.activo ? 'none' : BAN_FOREVER,
    })
    if (accessError) {
      return fail('El perfil se actualizó, pero no se pudo cambiar el acceso de la cuenta. Intenta de nuevo.', 500)
    }
    return NextResponse.json({ ok: true })
  }

  return fail('Acción no reconocida.', 400)
}
