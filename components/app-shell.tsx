'use client'

import { useState } from 'react'
import {
  BriefcaseBusiness,
  ClipboardList,
  FileBarChart,
  House,
  Menu,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import { CajaView } from '@/components/caja-view'
import { ConfiguracionView } from '@/components/configuracion-view'
import { GastoView } from '@/components/gasto-view'
import { HomeView } from '@/components/home-view'
import { InformesView } from '@/components/informes-view'
import { InventoryView } from '@/components/inventory-view'
import { MobileMoreSheet } from '@/components/mobile-more-sheet'
import { NotificationsButton } from '@/components/notifications-button'
import { NuevaVentaView } from '@/components/nueva-venta-view'
import { PlaceholderView } from '@/components/placeholder-view'
import { ProfileDialog } from '@/components/profile-dialog'
import { UsuariosView } from '@/components/usuarios-view'
import { VentasView } from '@/components/ventas-view'
import { Brand } from '@/components/ui-pieces'
import { signOut } from '@/lib/ecolimpieza/session'
import type { Profile } from '@/lib/ecolimpieza/types'
import { formatToday } from '@/lib/ecolimpieza/dates'
import '@/components/ecolimpieza.css'

type Section = { id: string; icon: LucideIcon; jefaOnly: boolean }

const SECTIONS: Section[] = [
  { id: 'Inicio', icon: House, jefaOnly: false },
  { id: 'Nueva venta', icon: ShoppingCart, jefaOnly: false },
  { id: 'Registrar gasto', icon: ReceiptText, jefaOnly: false },
  { id: 'Mis ventas', icon: ClipboardList, jefaOnly: false },
  { id: 'Productos e inventario', icon: Package, jefaOnly: false },
  { id: 'Caja y cierres', icon: WalletCards, jefaOnly: false },
  { id: 'Informes', icon: FileBarChart, jefaOnly: true },
  { id: 'Usuarios', icon: BriefcaseBusiness, jefaOnly: true },
  { id: 'Configuración', icon: Settings, jefaOnly: true },
]

const MOBILE_MORE_SECTIONS = ['Registrar gasto', 'Mis ventas', 'Caja y cierres', 'Informes', 'Usuarios', 'Configuración']

function initialsOf(fullName: string): string {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('')
}

export function AppShell({ profile }: { profile: Profile }) {
  const [section, setSection] = useState('Inicio')
  const [moreOpen, setMoreOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const isJefa = profile.rol === 'jefa'
  const visibleSections = SECTIONS.filter((item) => isJefa || !item.jefaOnly)
  const moreSections = visibleSections.filter((item) => MOBILE_MORE_SECTIONS.includes(item.id))

  function navigate(next: string) {
    setSection(next)
    setMoreOpen(false)
  }

  function renderSection() {
    if (section === 'Inicio') return <HomeView onNavigate={navigate} />
    if (section === 'Nueva venta') return <NuevaVentaView profile={profile} />
    if (section === 'Registrar gasto') return <GastoView profile={profile} />
    if (section === 'Mis ventas') return <VentasView profile={profile} />
    if (section === 'Productos e inventario') return <InventoryView isJefa={isJefa} profileId={profile.id} />
    if (section === 'Caja y cierres') return <CajaView profile={profile} />
    if (isJefa && section === 'Informes') return <InformesView />
    if (isJefa && section === 'Usuarios') return <UsuariosView profile={profile} />
    if (isJefa && section === 'Configuración') return <ConfiguracionView profile={profile} />
    return <PlaceholderView title={section} />
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <p className="nav-label">Menú principal</p>
        <nav className="nav" aria-label="Menú principal">
          {visibleSections.map(({ id, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={section === id ? 'active' : ''}
              aria-current={section === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={17} strokeWidth={section === id ? 2.5 : 1.8} />
              <span>{id}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <b>Tu espacio está listo</b>
          <p>Continúa configurando tu negocio para empezar a operar.</p>
          <div className="small-progress">
            <span />
          </div>
        </div>
        <button type="button" className="sign-out" onClick={() => signOut()}>
          Cerrar sesión
        </button>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">{formatToday(new Date())}</p>
            <h1 className="title">Hola, {profile.nombre_completo}</h1>
          </div>
          <div className="top-actions">
            <button type="button" className="period">Este mes⌄</button>
            <NotificationsButton onNavigate={navigate} />
            <button
              type="button"
              className="avatar avatar-button"
              aria-label="Abrir mi perfil"
              aria-haspopup="dialog"
              onClick={() => setProfileOpen(true)}
            >
              {initialsOf(profile.nombre_completo)}
            </button>
          </div>
        </header>
        {renderSection()}
      </main>

      <nav className="mobile-bar" aria-label="Navegación móvil">
        <button type="button" className={section === 'Inicio' ? 'active' : ''} aria-current={section === 'Inicio' ? 'page' : undefined} onClick={() => navigate('Inicio')}>
          <House size={18} />
          <span>Inicio</span>
        </button>
        <button type="button" className={section === 'Nueva venta' ? 'active' : ''} aria-current={section === 'Nueva venta' ? 'page' : undefined} onClick={() => navigate('Nueva venta')}>
          <ShoppingCart size={18} />
          <span>Venta</span>
        </button>
        <button type="button" className={section === 'Productos e inventario' ? 'active' : ''} aria-current={section === 'Productos e inventario' ? 'page' : undefined} onClick={() => navigate('Productos e inventario')}>
          <Package size={18} />
          <span>Inventario</span>
        </button>
        <button type="button" aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
          <Menu size={18} />
          <span>Más</span>
        </button>
      </nav>

      {moreOpen && (
        <MobileMoreSheet
          sections={moreSections}
          onNavigate={navigate}
          onSignOut={() => signOut()}
          onClose={() => setMoreOpen(false)}
        />
      )}
      {profileOpen && <ProfileDialog profile={profile} onClose={() => setProfileOpen(false)} />}
    </div>
  )
}
