import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/ConfirmDialog'

const DEMO = [
  { label: 'Admin', email: 'admin@email.com', password: 'Admin123!' },
  { label: 'Usuario', email: 'user@email.com', password: '123456' },
]

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: Location })?.from?.pathname ?? '/pedidos'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email.trim() || !password) return setError('Ingrese su email y contraseña.')
    setLoading(true)
    try {
      await login(email.trim(), password, remember)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-4 dark:from-slate-950 dark:via-slate-950 dark:to-indigo-950">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-2xl text-white shadow-lg shadow-indigo-600/30">📦</div>
          <h1 className="text-2xl font-bold">Gestión de Pedidos</h1>
          <p className="text-sm text-slate-500">Inicie sesión para continuar</p>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
          {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300">{error}</div>}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" autoComplete="username" autoFocus className="input" placeholder="usuario@email.com"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="password" className="label">Contraseña</label>
            <div className="relative">
              <input id="password" type={showPwd ? 'text' : 'password'} autoComplete="current-password" className="input pr-16"
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPwd((s) => !s)}
                className="absolute inset-y-0 right-2 my-auto h-7 rounded px-2 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                {showPwd ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded accent-indigo-600" />
            Recordar sesión en este equipo
          </label>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            {loading && <Spinner />} Ingresar
          </button>
        </form>

        <div className="card mt-4 p-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Usuarios de demostración</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="btn-secondary flex-col items-start gap-0 text-left"
                onClick={() => { setEmail(d.email); setPassword(d.password); setError(null) }}>
                <span className="font-semibold">{d.label}</span>
                <span className="text-xs text-slate-500">{d.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
