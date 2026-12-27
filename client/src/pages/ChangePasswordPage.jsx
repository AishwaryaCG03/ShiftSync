import { useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getApiError } from '../api/httpClient'
import { useAuth } from '../auth/AuthContext'
import { getDashboardPath } from '../auth/roles'
import Button from '../components/ui/Button'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'

function ChangePasswordPage() {
  const { changePassword, refreshSecurityToken, user } = useAuth()
  const { notify } = useNotifications()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!currentPassword) {
      nextErrors.currentPassword = 'Current password is required.'
    }

    if (newPassword.length < 12) {
      nextErrors.newPassword = 'Use at least 12 characters for your new password.'
    }

    if (confirmation !== newPassword) {
      nextErrors.confirmation = 'Password confirmation must match your new password.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    setFormError('')

    try {
      const updatedUser = await changePassword({ currentPassword, newPassword })
      notify('Your password has been changed. Previous sessions were signed out.', 'success')
      navigate(getDashboardPath(updatedUser), { replace: true })
    } catch (error) {
      const details = getApiError(error, 'Unable to change your password.')

      if (details.code === 'CSRF_INVALID') {
        try {
          await refreshSecurityToken()
          setFormError('Your security token was renewed. Please submit the form again.')
        } catch (_refreshError) {
          setFormError('Unable to renew your security token. Refresh the page and try again.')
        }
      } else {
        setFormError(details.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 py-10 sm:px-8">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-100 text-blue-700">
          <KeyRound aria-hidden="true" className="h-5 w-5" />
        </span>
        <p className="mt-6 text-sm font-semibold text-blue-700">
          {user.mustChangePassword ? 'Password required' : 'Account security'}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
          {user.mustChangePassword ? 'Set your own password' : 'Change your password'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {user.mustChangePassword
            ? 'Your initial password is temporary. Change it now to continue to ShiftSync.'
            : 'Use a strong new password to protect your ShiftSync account.'}
        </p>

        {formError && (
          <div aria-live="polite" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
            {formError}
          </div>
        )}

        <form className="mt-7 space-y-5" noValidate onSubmit={handleSubmit}>
          <TextField
            autoComplete="current-password"
            error={errors.currentPassword}
            id="current-password"
            label="Temporary password"
            onChange={(event) => setCurrentPassword(event.target.value)}
            type="password"
            value={currentPassword}
          />
          <TextField
            autoComplete="new-password"
            error={errors.newPassword}
            hint="Use at least 12 characters."
            id="new-password"
            label="New password"
            onChange={(event) => setNewPassword(event.target.value)}
            type="password"
            value={newPassword}
          />
          <TextField
            autoComplete="new-password"
            error={errors.confirmation}
            id="confirm-password"
            label="Confirm new password"
            onChange={(event) => setConfirmation(event.target.value)}
            type="password"
            value={confirmation}
          />
          <Button className="w-full" isLoading={isSubmitting} type="submit">
            {isSubmitting ? 'Updating password…' : 'Save new password'}
          </Button>
        </form>

        <p className="mt-5 flex gap-2 text-xs leading-5 text-slate-500">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-blue-600" />
          Changing your password signs out every previous ShiftSync session.
        </p>
      </section>
    </main>
  )
}

export default ChangePasswordPage
