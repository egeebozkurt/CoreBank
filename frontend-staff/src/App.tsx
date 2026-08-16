import { Routes, Route, Navigate } from 'react-router-dom'
import { RouteGuard } from './components/RouteGuard'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { StaffDashboardPage } from './pages/StaffDashboardPage'
import { StaffKycPage } from './pages/StaffKycPage'
import { StaffLoansPage } from './pages/StaffLoansPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/staff/dashboard" element={
        <RouteGuard allowedRole="STAFF">
          <Layout><StaffDashboardPage /></Layout>
        </RouteGuard>
      } />
      <Route path="/staff/kyc" element={
        <RouteGuard allowedRole="STAFF">
          <Layout><StaffKycPage /></Layout>
        </RouteGuard>
      } />
      <Route path="/staff/loans" element={
        <RouteGuard allowedRole="STAFF">
          <Layout><StaffLoansPage /></Layout>
        </RouteGuard>
      } />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
