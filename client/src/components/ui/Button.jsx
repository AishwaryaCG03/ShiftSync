import { LoaderCircle } from 'lucide-react'

const variants = {
  primary: 'bg-blue-600 text-white hover:bg-blue-500 focus-visible:outline-blue-400',
  secondary:
    'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus-visible:outline-slate-500',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 focus-visible:outline-rose-400',
  ghost: 'text-slate-600 hover:bg-slate-100 focus-visible:outline-slate-500',
}

function Button({
  children,
  className = '',
  disabled = false,
  isLoading = false,
  type = 'button',
  variant = 'primary',
  ...props
}) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      disabled={isLoading || disabled}
      type={type}
      {...props}
    >
      {isLoading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export default Button
