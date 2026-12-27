import { LoaderCircle } from 'lucide-react'

function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="grid min-h-48 place-items-center px-6 text-center text-slate-600" role="status">
      <div>
        <LoaderCircle aria-hidden="true" className="mx-auto h-7 w-7 animate-spin text-blue-600" />
        <p className="mt-3 text-sm font-medium">{label}</p>
      </div>
    </div>
  )
}

export default PageLoader
