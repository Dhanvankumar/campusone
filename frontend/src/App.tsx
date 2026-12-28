import { Navigate, Route, Routes, useLocation } from 'react-router'
import Layout from './components/Layout'
import { useScope } from './lib/hooks'
import Admission from './pages/Admission'
import ApplicationReceipt from './pages/ApplicationReceipt'
import Admins from './pages/Admins'
import Bill from './pages/Bill'
import Colleges from './pages/Colleges'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import Login from './pages/Login'
import Admissions from './pages/Admissions'
import StudentDocument from './pages/StudentDocument'
import BillReceipt from './pages/BillReceipt'
import MitraDetail from './pages/MitraDetail'
import Mitras from './pages/Mitras'
import Receipt from './pages/Receipt'
import StudentProfile from './pages/StudentProfile'
import Students from './pages/Students'

export default function App() {
  const { user, isStaff } = useScope()
  const location = useLocation()
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admission" element={<Admission />} />
        <Route path="/application-receipt/:id" element={<ApplicationReceipt />} />
        <Route path="/admin" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }
  if (location.pathname === '/admin') return <Navigate to="/" replace />

  // Each role lands on the screen that matters to them.
  const home =
    isStaff ? <Dashboard />
    : user.role === 'student' ? <Navigate to={`/students/${user.studentId}`} replace />
    : <Navigate to={`/mitra/${user.mitraId}`} replace />

  return (
    <Routes>
      <Route path="/admission" element={<Admission />} />
      <Route path="/application-receipt/:id" element={<ApplicationReceipt />} />
      <Route element={<Layout />}>
        <Route index element={home} />
        <Route path="students" element={isStaff ? <Students /> : <Navigate to="/" replace />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route path="students/:id/document/:type" element={<StudentDocument />} />
        <Route path="receipt/:id" element={<Receipt />} />
        <Route path="admins" element={user.role === 'super_admin' ? <Admins /> : <Navigate to="/" replace />} />
        <Route path="colleges" element={user.role === 'super_admin' ? <Colleges /> : <Navigate to="/" replace />} />
        <Route path="mitra" element={isStaff ? <Mitras /> : <Navigate to="/" replace />} />
        <Route path="mitra/:id" element={<MitraDetail />} />
        <Route path="mitra-bills" element={isStaff ? <Mitras view="bills" /> : <Navigate to="/" replace />} />
        <Route path="admissions" element={isStaff ? <Admissions /> : <Navigate to="/" replace />} />
        <Route path="admissions/form" element={isStaff ? <Admission embedded /> : <Navigate to="/" replace />} />
        <Route path="bill/:id" element={<Bill />} />
        <Route path="bill-receipt/:id" element={<BillReceipt />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
