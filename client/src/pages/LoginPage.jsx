import { useState } from 'react'
import { CalendarClock, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { getApiError } from '../api/httpClient'
import { useAuth } from '../auth/AuthContext'
import { getDashboardPath } from '../auth/roles'
import Button from '../components/ui/Button'
import TextField from '../components/ui/TextField'
import { useNotifications } from '../feedback/NotificationContext'

function LoginPage() {
  const { login, refreshSecurityToken, sessionError } = useAuth()
  const { notify } = useNotifications()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}

    if (!email.trim()) {
      nextErrors.email = 'Email is required.'
    }

    if (!password) {
      nextErrors.password = 'Password is required.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    setFormError('')

    try {
      const user = await login({ email, password })
      notify(`Welcome back, ${user.fullName}.`, 'success')
      const destination = user.mustChangePassword
        ? '/change-password'
        : location.state?.from?.pathname || getDashboardPath(user)
      navigate(destination, { replace: true })
    } catch (error) {
      const details = getApiError(error, 'Unable to sign in. Please try again.')

      if (details.code === 'CSRF_INVALID') {
        try {
          await refreshSecurityToken()
          setFormError('Your security token was renewed. Please submit your sign-in details again.')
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
    <main className="min-h-screen bg-slate-100 lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(30rem,1.05fr)]">
      <section className="hidden bg-slate-950 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="flex items-center gap-3 text-xl font-bold tracking-tight">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-500 text-slate-950">
            <CalendarClock aria-hidden="true" className="h-6 w-6" />
          </span>
          ShiftSync
        </div>
        <div className="max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">Workforce access</p>
          <h1 className="mt-5 text-4xl font-bold leading-tight">A dependable start to every working day.</h1>
          <p className="mt-5 text-base leading-7 text-slate-300">
            Secure access for the people who keep schedules, teams, and operations moving.
          </p>
          <div className="mt-10 flex gap-3 rounded-xl border border-slate-700 bg-slate-900 px-4 py-4 text-sm text-slate-200">
            <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-blue-300" />
            <span>Sessions, roles, and account access are protected by ShiftSync security controls.</span>
          </div>
        </div>
        <p className="text-sm text-slate-400">Designed for focused, secure workforce operations.</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white">
              <CalendarClock aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="text-xl font-bold tracking-tight text-slate-950">ShiftSync</span>
          </div>
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:mt-0">
            <p className="text-sm font-semibold text-blue-700">Secure sign in</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Use the credentials assigned to your ShiftSync account.
            </p>

            {(formError || sessionError?.message) && (
              <div aria-live="polite" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                {formError || sessionError.message}
              </div>
            )}

            <form className="mt-7 space-y-5" noValidate onSubmit={handleSubmit}>
              <TextField
                autoComplete="email"
                error={errors.email}
                id="email"
                label="Email address"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                type="email"
                value={email}
              />
              <TextField
                autoComplete="current-password"
                error={errors.password}
                id="password"
                label="Password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                suffix={
                  <button
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 px-3 text-slate-500 hover:text-slate-800"
                    onClick={() => setShowPassword((current) => !current)}
                    type="button"
                  >
                    {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                  </button>
                }
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <Button className="w-full" isLoading={isSubmitting} type="submit">
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </div>
          <Link className="mt-5 block text-center text-sm font-medium text-slate-600 hover:text-blue-700" to="/status">
            View system status
          </Link>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
