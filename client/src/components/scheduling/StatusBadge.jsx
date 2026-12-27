const colors = {
  Pending: 'bg-amber-100 text-amber-800',
  'Awaiting Approval': 'bg-blue-100 text-blue-800',
  Approved: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
  Cancelled: 'bg-slate-200 text-slate-700',
  Expired: 'bg-slate-200 text-slate-700',
  'No Match': 'bg-slate-200 text-slate-700',
}

function StatusBadge({ status }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>
}

export default StatusBadge
