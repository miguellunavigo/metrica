import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { pedidosApi } from '../api/pedidos'
import { ESTADOS, ESTADO_LABEL, type Pedido, type PedidoInput } from '../api/types'
import { Spinner } from '../components/ConfirmDialog'
import { EstadoBadge } from '../components/EstadoBadge'
import { useToast } from '../components/Toast'
import { formatDateTime, formatMoney, toInputDate, todayInputDate } from '../lib/format'

interface FormState { numeroPedido: string; cliente: string; fecha: string; total: string; estado: PedidoInput['estado'] }
type Errors = Partial<Record<keyof FormState, string>>

const EMPTY: FormState = { numeroPedido: '', cliente: '', fecha: todayInputDate(), total: '', estado: 'Registrado' }

function validate(f: FormState): Errors {
  const e: Errors = {}
  if (!f.numeroPedido.trim()) e.numeroPedido = 'El número de pedido es obligatorio.'
  else if (!/^[A-Za-z0-9-]+$/.test(f.numeroPedido.trim())) e.numeroPedido = 'Solo letras, números y guiones.'
  else if (f.numeroPedido.trim().length > 50) e.numeroPedido = 'Máximo 50 caracteres.'
  if (!f.cliente.trim()) e.cliente = 'El cliente es obligatorio.'
  else if (f.cliente.trim().length > 150) e.cliente = 'Máximo 150 caracteres.'
  if (!f.fecha) e.fecha = 'La fecha es obligatoria.'
  const total = Number(f.total)
  if (f.total === '' || Number.isNaN(total)) e.total = 'Ingrese un total válido.'
  else if (total <= 0) e.total = 'El total debe ser mayor a 0.'
  else if (!/^\d+(\.\d{1,2})?$/.test(f.total)) e.total = 'Máximo 2 decimales.'
  return e
}

export function PedidoFormPage() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState<FormState>(EMPTY)
  const [original, setOriginal] = useState<Pedido | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({})
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!isEdit) return
    const ctrl = new AbortController()
    pedidosApi.get(Number(id), ctrl.signal)
      .then((p) => {
        setOriginal(p)
        setForm({ numeroPedido: p.numeroPedido, cliente: p.cliente, fecha: toInputDate(p.fecha), total: String(p.total), estado: p.estado })
      })
      .catch((e) => { if (e.name !== 'AbortError') setLoadError(e instanceof ApiError ? e.message : 'No se pudo cargar el pedido.') })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false) })
    return () => ctrl.abort()
  }, [id, isEdit])

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    const next = { ...form, [k]: v }
    setForm(next)
    if (touched[k]) setErrors((prev) => ({ ...prev, [k]: validate(next)[k] }))
  }
  const blur = (k: keyof FormState) => {
    setTouched((t) => ({ ...t, [k]: true }))
    setErrors((prev) => ({ ...prev, [k]: validate(form)[k] }))
  }

  const dirty = !original
    ? JSON.stringify({ ...form, fecha: '' }) !== JSON.stringify({ ...EMPTY, fecha: '' })
    : form.numeroPedido !== original.numeroPedido || form.cliente !== original.cliente ||
      form.fecha !== toInputDate(original.fecha) || Number(form.total) !== original.total || form.estado !== original.estado

  useEffect(() => {
    if (!dirty || saving) return
    const handler = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty, saving])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(form)
    setErrors(v)
    setTouched({ numeroPedido: true, cliente: true, fecha: true, total: true, estado: true })
    if (Object.values(v).some(Boolean)) return

    const payload: PedidoInput = {
      numeroPedido: form.numeroPedido.trim().toUpperCase(),
      cliente: form.cliente.trim(),
      fecha: form.fecha,
      total: Number(form.total),
      estado: form.estado,
    }
    setSaving(true)
    try {
      const saved = isEdit ? await pedidosApi.update(Number(id), payload) : await pedidosApi.create(payload)
      toast.success(isEdit ? `Pedido ${saved.numeroPedido} actualizado.` : `Pedido ${saved.numeroPedido} creado.`)
      navigate('/pedidos', { state: { highlightId: saved.id } })
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrors: Errors = {}
        Object.entries(err.fieldErrors).forEach(([k, msgs]) => { fieldErrors[k as keyof FormState] = msgs[0] })
        if (err.status === 409) fieldErrors.numeroPedido = err.message
        setErrors((prev) => ({ ...prev, ...fieldErrors }))
        toast.error(err.message)
      } else {
        toast.error('No se pudo guardar el pedido.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center p-20 text-indigo-600"><Spinner className="h-8 w-8" /></div>
  if (loadError) return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <div className="text-4xl">🔎</div>
      <p className="mt-2 font-medium">{loadError}</p>
      <Link to="/pedidos" className="btn-secondary mt-4">Volver al listado</Link>
    </div>
  )

  const field = (k: keyof FormState) => `input ${errors[k] ? 'input-error' : ''}`
  const err = (k: keyof FormState) => errors[k] && <p id={`${k}-error`} className="mt-1 text-xs text-rose-600">{errors[k]}</p>

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav className="text-sm text-slate-500" aria-label="Ruta">
        <Link to="/pedidos" className="hover:text-indigo-600">Pedidos</Link> <span className="mx-1">/</span>
        <span className="text-slate-800 dark:text-slate-200">{isEdit ? `Editar ${original?.numeroPedido}` : 'Nuevo pedido'}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <form onSubmit={submit} className="card space-y-5 p-6" noValidate>
          <div>
            <h1 className="text-xl font-bold">{isEdit ? 'Editar pedido' : 'Nuevo pedido'}</h1>
            <p className="text-sm text-slate-500">Los campos marcados con * son obligatorios.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="numeroPedido" className="label">N° de pedido *</label>
              <input id="numeroPedido" className={`${field('numeroPedido')} font-mono uppercase`} placeholder="PED-001" maxLength={50}
                value={form.numeroPedido} onChange={(e) => set('numeroPedido', e.target.value)} onBlur={() => blur('numeroPedido')}
                aria-invalid={!!errors.numeroPedido} aria-describedby="numeroPedido-error" autoFocus={!isEdit} />
              {err('numeroPedido')}
            </div>
            <div>
              <label htmlFor="fecha" className="label">Fecha *</label>
              <input id="fecha" type="date" className={field('fecha')} value={form.fecha}
                onChange={(e) => set('fecha', e.target.value)} onBlur={() => blur('fecha')} aria-invalid={!!errors.fecha} />
              {err('fecha')}
            </div>
          </div>

          <div>
            <label htmlFor="cliente" className="label">Cliente *</label>
            <input id="cliente" className={field('cliente')} placeholder="Nombre o razón social" maxLength={150}
              value={form.cliente} onChange={(e) => set('cliente', e.target.value)} onBlur={() => blur('cliente')}
              aria-invalid={!!errors.cliente} />
            <div className="flex justify-between">{err('cliente') ?? <span />}<span className="mt-1 text-xs text-slate-400">{form.cliente.length}/150</span></div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="total" className="label">Total (S/) *</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">S/</span>
                <input id="total" type="number" inputMode="decimal" step="0.01" min="0.01" className={`${field('total')} pl-9 text-right tabular-nums`}
                  placeholder="0.00" value={form.total} onChange={(e) => set('total', e.target.value)} onBlur={() => blur('total')}
                  aria-invalid={!!errors.total} />
              </div>
              {err('total') ?? (Number(form.total) > 0 && <p className="mt-1 text-xs text-slate-400">{formatMoney(Number(form.total))}</p>)}
            </div>
            <div>
              <span className="label">Estado *</span>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Estado">
                {ESTADOS.map((s) => (
                  <button type="button" key={s} role="radio" aria-checked={form.estado === s} onClick={() => set('estado', s)}
                    className={`rounded-full transition ${form.estado === s ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : 'opacity-50 hover:opacity-100'}`}
                    title={ESTADO_LABEL[s]}>
                    <EstadoBadge estado={s} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <Link to="/pedidos" className="btn-secondary">Cancelar</Link>
            <button type="submit" className="btn-primary" disabled={saving || (isEdit && !dirty)}>
              {saving && <Spinner />}{isEdit ? 'Guardar cambios' : 'Crear pedido'}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="card p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Vista previa</p>
            <p className="mt-2 font-mono text-lg font-semibold">{form.numeroPedido.toUpperCase() || 'PED-…'}</p>
            <p className="truncate text-sm">{form.cliente || 'Cliente'}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{formatMoney(Number(form.total) || 0)}</p>
            <div className="mt-2"><EstadoBadge estado={form.estado} /></div>
          </div>
          {original && (
            <div className="card space-y-2 p-4 text-xs text-slate-500">
              <p className="font-medium uppercase tracking-wide">Auditoría</p>
              <p>Creado: {formatDateTime(original.createdAt)}<br />por {original.createdBy ?? '—'}</p>
              {original.updatedAt && <p>Modificado: {formatDateTime(original.updatedAt)}<br />por {original.updatedBy ?? '—'}</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
