import { AlertTriangle, X } from 'lucide-react'
import Button from './Button'

function ConfirmDialog({ confirmLabel = 'Confirm', description, isLoading, onCancel, onConfirm, open, title }) {
  if (!open) {
    return null
  }

  return (
    <div
      aria-labelledby="confirm-dialog-title"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 px-4"
      role="dialog"
    >
      <section className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 text-amber-700">
              <AlertTriangle aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900" id="confirm-dialog-title">
                {title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
            </div>
          </div>
          <button
            aria-label="Close confirmation dialog"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            onClick={onCancel}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel} variant="secondary">
            Cancel
          </Button>
          <Button isLoading={isLoading} onClick={onConfirm} variant="danger">
            {confirmLabel}
          </Button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDialog
