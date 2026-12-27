function EmptyState({ action, description, icon: Icon, title }) {
  return (
    <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      {Icon && <Icon aria-hidden="true" className="mx-auto h-7 w-7 text-slate-400" />}
      <h2 className="mt-3 text-base font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </section>
  )
}

export default EmptyState
