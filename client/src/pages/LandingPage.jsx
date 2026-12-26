import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CalendarClock, ShieldCheck, Workflow } from 'lucide-react'
import { apiBaseUrl, getHealth } from '../api/healthApi'
import ConnectionStatus from '../components/ConnectionStatus'

const features = [
  {
    icon: Workflow,
    title: 'One reliable workflow',
    description: 'Build scheduling around a clear, dependable foundation.',
  },
  {
    icon: ShieldCheck,
    title: 'Truthful by default',
    description: 'See the real availability of the API and database before work begins.',
  },
]

function LandingPage() {
  const mountedRef = useRef(true)
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [lastChecked, setLastChecked] = useState(null)

  const refreshHealth = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const response = await getHealth()

      if (!mountedRef.current) {
        return
      }

      setHealth(response)
      setLastChecked(new Date())
    } catch (requestError) {
      if (!mountedRef.current) {
        return
      }

      setHealth(null)
      setLastChecked(new Date())
      setError(
        requestError.code === 'ECONNABORTED'
          ? 'The health check timed out. Please try again.'
          : 'The ShiftSync API is not reachable at the configured address.',
      )
    } finally {
      if (mountedRef.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    refreshHealth()

    const interval = window.setInterval(refreshHealth, 30000)

    return () => {
      mountedRef.current = false
      window.clearInterval(interval)
    }
  }, [refreshHealth])

  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="absolute inset-x-0 top-0 -z-0 h-[32rem] bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.22),_transparent_42%),radial-gradient(circle_at_top_right,_rgba(99,102,241,0.18),_transparent_38%)]" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8 sm:px-10 lg:px-12">
        <header className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky-400 text-slate-950 shadow-lg shadow-sky-400/20">
            <CalendarClock aria-hidden="true" className="h-6 w-6" />
          </span>
          <span className="text-xl font-bold tracking-tight">ShiftSync</span>
        </header>

        <div className="grid flex-1 items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <section>
            <p className="inline-flex rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1 text-sm font-medium text-sky-200">
              Workforce scheduling, in sync
            </p>
            <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              A stronger start for every shift.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              ShiftSync is establishing the connected foundation for dependable workforce
              scheduling. This page reports live service availability instead of assuming it.
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {features.map(({ icon: Icon, title, description }) => (
                <article
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 backdrop-blur"
                  key={title}
                >
                  <Icon aria-hidden="true" className="h-5 w-5 text-sky-300" />
                  <h2 className="mt-4 font-semibold text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="lg:pl-6">
            <ConnectionStatus
              error={error}
              health={health}
              isLoading={isLoading}
              lastChecked={lastChecked}
              onRefresh={refreshHealth}
            />
            <a
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-sky-200 transition hover:text-sky-100"
              href={`${apiBaseUrl}/health`}
              rel="noreferrer"
              target="_blank"
            >
              Open live health response
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </section>
        </div>

        <footer className="border-t border-slate-800 pt-6 text-sm text-slate-500">
          Phase 1 foundation · Service status updates every 30 seconds
        </footer>
      </div>
    </main>
  )
}

export default LandingPage
