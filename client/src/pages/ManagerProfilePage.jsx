import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import { managerNavigation } from '../navigation'

function ManagerProfilePage() {
  const { user } = useAuth()
  return <AppShell navigation={managerNavigation} title="My profile"><p className="text-sm font-semibold text-blue-700">Manager account</p><h2 className="mt-1 text-2xl font-bold text-slate-950">Your profile</h2><section className="mt-6 max-w-xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm">{[['Full name', user.fullName], ['Email', user.email], ['Employee ID', user.employeeId], ['Department', user.department], ['Designation', user.designation]].map(([label, value]) => <div className="border-b border-slate-100 py-3 last:border-0" key={label}><p className="text-xs font-semibold uppercase text-slate-500">{label}</p><p className="mt-1 text-sm font-medium text-slate-900">{value}</p></div>)}</section></AppShell>
}

export default ManagerProfilePage
