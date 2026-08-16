import { Routes, Route, Navigate } from 'react-router-dom'
import { RouteGuard } from './components/RouteGuard'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardPage } from './pages/DashboardPage'
import { ProfilePage } from './pages/ProfilePage'
import { TransferPage } from './pages/TransferPage'
import { LoansPage } from './pages/LoansPage'
import { StaffKycPage } from './pages/StaffKycPage'
import { StaffLoansPage } from './pages/StaffLoansPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={
        <RouteGuard allowedRole="CUSTOMER">
          <Layout><DashboardPage /></Layout>
        </RouteGuard>
      } />
      <Route path="/profile" element={
        <RouteGuard allowedRole="CUSTOMER">
          <Layout><ProfilePage /></Layout>
        </RouteGuard>
      } />
      <Route path="/transfer" element={
        <RouteGuard allowedRole="CUSTOMER">
          <Layout><TransferPage /></Layout>
        </RouteGuard>
      } />
      <Route path="/loans" element={
        <RouteGuard allowedRole="CUSTOMER">
          <Layout><LoansPage /></Layout>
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
