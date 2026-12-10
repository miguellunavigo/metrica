import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../hooks/useTheme'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive
    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'}`

export function Layout() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const links = (
    <>
      <NavLink to="/pedidos" end className={navClass} onClick={() => setOpen(false)}>📋 Pedidos</NavLink>
      <NavLink to="/pedidos/nuevo" className={navClass} onClick={() => setOpen(false)}>➕ Nuevo pedido</NavLink>
    </>
  )

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <button className="btn-ghost md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Abrir menú" aria-expanded={open}>☰</button>
          <NavLink to="/pedidos" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">📦</span>
            <span className="hidden sm:inline">Gestión de Pedidos</span>
          </NavLink>
          <nav className="ml-4 hidden items-center gap-1 md:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn-ghost" onClick={toggle} title={dark ? 'Tema claro' : 'Tema oscuro'} aria-label="Cambiar tema">{dark ? '☀️' : '🌙'}</button>
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium leading-tight">{user?.nombre}</div>
              <div className="text-xs text-slate-500">{user?.email} · <span className={user?.rol === 'Admin' ? 'text-indigo-600 dark:text-indigo-400' : ''}>{user?.rol}</span></div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {user?.nombre.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <button className="btn-secondary px-3" onClick={() => { logout(); navigate('/login') }}>Salir</button>
          </div>
        </div>
        {open && <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-2 md:hidden dark:border-slate-800">{links}</nav>}
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="py-4 text-center text-xs text-slate-400">Reto técnico Fullstack · .NET 9 + React</footer>
    </div>
  )
}
