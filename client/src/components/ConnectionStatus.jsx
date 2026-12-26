import {
  CheckCircle2,
  CircleAlert,
  Database,
  LoaderCircle,
  RefreshCw,
  Server,
  WifiOff,
} from 'lucide-react'

const statusStyles = {
  loading: {
    icon: LoaderCircle,
    label: 'Checking connection',
    panel: 'border-sky-400/30 bg-sky-400/10 text-sky-100',
    iconClass: 'animate-spin text-sky-300',
  },
  ok: {
    icon: CheckCircle2,
    label: 'All systems connected',
    panel: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-50',
    iconClass: 'text-emerald-300',
  },
  degraded: {
    icon: CircleAlert,
    label: 'Running with limited connectivity',
    panel: 'border-amber-400/30 bg-amber-400/10 text-amber-50',
    iconClass: 'text-amber-300',
  },
  unavailable: {
    icon: WifiOff,
    label: 'Unable to reach the API',
    panel: 'border-rose-400/30 bg-rose-400/10 text-rose-50',
    iconClass: 'text-rose-300',
  },
}

function titleCase(value) {
  if (!value) {
    return 'Unknown'
  }

  return value.charAt(0).toUpperCase() + value.slice(1)
}

function DetailCard({ icon: Icon, label, value, tone }) {
  const toneClass =
    tone === 'ok'
      ? 'text-emerald-300'
      : tone === 'degraded'
        ? 'text-amber-300'
        : 'text-rose-300'

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-950/30 p-4">
      <div className="flex items-center gap-2 text-sm text-slate-300">
        <Icon aria-hidden="true" className="h-4 w-4" />
        {label}
      </div>
      <p className={`mt-2 text-lg font-semibold ${toneClass}`}>{value}</p>
    </div>
  )
}

function ConnectionStatus({ health, isLoading, error, lastChecked, onRefresh }) {
  const hasHealthResponse = Boolean(health)
  const overallStatus = error
    ? 'unavailable'
    : isLoading && !hasHealthResponse
      ? 'loading'
      : health?.data?.status === 'ok' && health.httpStatus === 200
        ? 'ok'
        : 'degraded'
  const presentation = statusStyles[overallStatus]
  const StatusIcon = presentation.icon
  const databaseStatus = health?.data?.database?.status
  const apiStatus = health?.data?.api?.status
  const responseMessage = health?.data?.message
  const checkedAt = lastChecked
    ? new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      }).format(lastChecked)
    : null

  return (
    <section
      aria-atomic="true"
      aria-live="polite"
      className={`rounded-2xl border p-5 shadow-2xl shadow-slate-950/30 ${presentation.panel}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <StatusIcon
            aria-hidden="true"
            className={`mt-0.5 h-6 w-6 shrink-0 ${presentation.iconClass}`}
          />
          <div>
            <h2 className="text-lg font-semibold">{presentation.label}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-200/90">
              {error ||
                responseMessage ||
                'Connection status is based on the live ShiftSync health endpoint.'}
            </p>
          </div>
        </div>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-current/30 bg-slate-950/20 px-3 py-2 text-sm font-medium transition hover:bg-slate-950/40 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isLoading}
          onClick={onRefresh}
          type="button"
        >
          <RefreshCw
            aria-hidden="true"
            className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <DetailCard
          icon={Server}
          label="API service"
          tone={apiStatus === 'available' ? 'ok' : overallStatus}
          value={apiStatus === 'available' ? 'Reachable' : hasHealthResponse ? 'Responding' : 'Unavailable'}
        />
        <DetailCard
          icon={Database}
          label="Database"
          tone={databaseStatus === 'connected' ? 'ok' : hasHealthResponse ? 'degraded' : 'unavailable'}
          value={databaseStatus === 'connected' ? 'Connected' : titleCase(databaseStatus)}
        />
      </div>

      {checkedAt && (
        <p className="mt-4 text-xs text-slate-300/80">Last checked at {checkedAt}</p>
      )}
    </section>
  )
}

export default ConnectionStatus
