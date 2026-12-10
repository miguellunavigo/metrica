import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center p-10 text-center">
      <div className="text-6xl font-bold text-indigo-600">404</div>
      <p className="mt-2 text-slate-500">La página que busca no existe.</p>
      <Link to="/pedidos" className="btn-primary mt-6">Ir a pedidos</Link>
    </div>
  )
}
