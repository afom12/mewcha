import VolunteerPage from './pages/VolunteerPage'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Launcher from './pages/Launcher'
import PhonePage from './pages/PhonePage'
import Dashboard from './pages/Dashboard'
import FundPage from './pages/FundPage'
import UssdPage from './pages/UssdPage'
import BranchPage from './pages/BranchPage'
import ProviderPage from './pages/ProviderPage'
import AdminPage from './pages/AdminPage'
import StagePage from './pages/StagePage'
import StaffGate from './components/StaffGate'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Launcher />} />
        <Route path="/phone" element={<PhonePage />} />
        <Route path="/ussd" element={<UssdPage />} />
        <Route path="/fund" element={<FundPage />} />
        <Route path="/dashboard" element={<StaffGate role="caseworker">{(p) => <Dashboard {...p} />}</StaffGate>} />
        <Route path="/provider" element={<StaffGate role="provider">{(p) => <ProviderPage {...p} />}</StaffGate>} />
        <Route path="/branch" element={<StaffGate role="teller">{(p) => <BranchPage {...p} />}</StaffGate>} />
        <Route path="/admin" element={<StaffGate role="admin">{(p) => <AdminPage {...p} />}</StaffGate>} />
        <Route path="/stage" element={<StagePage />} />
        <Route path="/volunteer" element={<VolunteerPage />} />
      </Routes>
    </BrowserRouter>
  )
}
