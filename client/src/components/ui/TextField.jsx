function TextField({
  className = '',
  error,
  hint,
  id,
  label,
  suffix,
  ...props
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          aria-describedby={describedBy || undefined}
          aria-invalid={Boolean(error)}
          className={`block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500 ${suffix ? 'pr-11' : ''}`}
          id={id}
          {...props}
        />
        {suffix}
      </div>
      {hint && (
        <p className="mt-1.5 text-xs leading-5 text-slate-500" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1.5 text-xs font-medium leading-5 text-rose-700" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export default TextField
