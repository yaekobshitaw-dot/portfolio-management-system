import { LoaderCircle } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../../contexts/adminAuth.js'

function ProtectedRoute({ children }) {
  const { status } = useAdminAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 text-slate-300">
        <div className="flex items-center gap-3 text-sm" role="status">
          <LoaderCircle className="animate-spin text-blue-400" size={20} aria-hidden="true" />
          Verifying your session…
        </div>
      </main>
    )
  }

  if (status !== 'authenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return children || <Outlet />
}

export default ProtectedRoute
