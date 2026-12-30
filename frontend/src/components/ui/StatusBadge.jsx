const STATUS_STYLES = {
  // Positive / Completed
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Passed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reviewed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Supervisor Approved': 'bg-teal-50 text-teal-700 border-teal-200',
  'Examiner Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Final Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // In Progress / Under Review
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Proposal Stage': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Thesis Submitted': 'bg-purple-50 text-purple-700 border-purple-200',
  'Thesis Review': 'bg-purple-50 text-purple-700 border-purple-200',
  'Defense Scheduled': 'bg-violet-50 text-violet-700 border-violet-200',
  'Defense Stage': 'bg-violet-50 text-violet-700 border-violet-200',

  // Warning / Revision
  'Revision Required': 'bg-amber-50 text-amber-700 border-amber-200',
  'Corrections Required': 'bg-amber-50 text-amber-700 border-amber-200',
  'Needs Attention': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pass with Minor Corrections': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pass with Major Corrections': 'bg-orange-50 text-orange-700 border-orange-200',
  'Passed with Corrections': 'bg-amber-50 text-amber-700 border-amber-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'On Hold': 'bg-amber-50 text-amber-700 border-amber-200',
  Postponed: 'bg-amber-50 text-amber-700 border-amber-200',

  // Neutral / Draft
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  'Not Started': 'bg-slate-100 text-slate-600 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',

  // Negative / Rejected
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Fail: 'bg-rose-50 text-rose-700 border-rose-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {status}
    </span>
  );
}
