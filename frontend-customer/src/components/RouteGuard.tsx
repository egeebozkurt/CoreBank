import { Navigate } from 'react-router-dom'
import { isAuthenticated, getRole } from '../auth'

interface Props {
  children: React.ReactNode
  allowedRole?: string
}

export function RouteGuard({ children, allowedRole }: Props) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  if (allowedRole && getRole() !== allowedRole) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
