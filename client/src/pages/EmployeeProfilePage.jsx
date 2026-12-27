import { KeyRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AppShell from '../components/layout/AppShell'
import { employeeNavigation } from '../navigation'

function ProfileItem({ label, value }) {
  return (
    <div className="border-b border-slate-100 py-4 last:border-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{value || 'Not provided'}</p>
    </div>
  )
}

function EmployeeProfilePage() {
  const { user } = useAuth()

  return (
    <AppShell navigation={employeeNavigation} title="My profile">
      <section className="max-w-3xl">
        <p className="text-sm font-semibold text-blue-700">Personal account</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Your profile</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Review the details assigned to your ShiftSync account. Contact your manager to change employment information.
        </p>
      </section>
      <section className="mt-7 max-w-3xl rounded-xl border border-slate-200 bg-white p-6">
        <ProfileItem label="Full name" value={user.fullName} />
        <ProfileItem label="Email address" value={user.email} />
        <ProfileItem label="Employee ID" value={user.employeeId} />
        <ProfileItem label="Department" value={user.department} />
        <ProfileItem label="Designation" value={user.designation} />
        <ProfileItem label="Skills" value={user.skills?.length ? user.skills.join(', ') : 'No skills listed'} />
      </section>
      <Link
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        to="/change-password"
      >
        <KeyRound aria-hidden="true" className="h-4 w-4" />
        Change password
      </Link>
    </AppShell>
  )
}

export default EmployeeProfilePage
