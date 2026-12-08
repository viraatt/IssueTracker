const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  High: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-purple-50 text-purple-700 border-purple-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function IssueCard({ issue, onEdit, onDelete }) {
  const priorityClass = PRIORITY_STYLES[issue.priority] || PRIORITY_STYLES.Medium;
  const statusClass = STATUS_STYLES[issue.status] || STATUS_STYLES.Open;

  const formattedDate = issue.createdAt
    ? new Date(issue.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${priorityClass}`}
          >
            {issue.priority}
          </span>
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${statusClass}`}
          >
            {issue.status}
          </span>
        </div>

        <h2 className="mt-3 text-base font-semibold text-slate-900">{issue.title}</h2>
        <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">{issue.description}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-400">{formattedDate}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(issue)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(issue)}
            className="rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
