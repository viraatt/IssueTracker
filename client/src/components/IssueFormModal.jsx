import { useEffect, useId, useRef, useState } from 'react';

const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Open', 'In Progress', 'Resolved'];

function IssueFormContent({ issue, onClose, onSubmit, submitting, error }) {
  const isEditing = Boolean(issue);
  const [title, setTitle] = useState(issue?.title || '');
  const [description, setDescription] = useState(issue?.description || '');
  const [priority, setPriority] = useState(issue?.priority || 'Medium');
  const [status, setStatus] = useState(issue?.status || 'Open');
  const [validationError, setValidationError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setValidationError('');

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (!trimmedTitle || !trimmedDescription) {
      setValidationError('Title and description are required.');
      return;
    }

    onSubmit({
      title: trimmedTitle,
      description: trimmedDescription,
      priority,
      status,
    });
  }

  const displayError = validationError || error;

  return (
    <>
      {displayError && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {displayError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="issue-title" className="block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="issue-title"
            name="title"
            type="text"
            required
            autoFocus
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary of the issue"
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="issue-description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="issue-description"
            name="description"
            required
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Steps to reproduce, expected behavior, or context..."
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="issue-priority" className="block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id="issue-priority"
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-status" className="block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="issue-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create issue'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function IssueFormModal({ open, issue, onClose, onSubmit, submitting, error }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isEditing = Boolean(issue);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg"
    >
      <div className="mb-4 flex items-center justify-between">
        <h1 id={titleId} className="text-lg font-semibold text-slate-900">
          {isEditing ? 'Edit issue' : 'New issue'}
        </h1>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          Close
        </button>
      </div>

      {open && (
        <IssueFormContent
          key={issue?._id || 'new'}
          issue={issue}
          onClose={onClose}
          onSubmit={onSubmit}
          submitting={submitting}
          error={error}
        />
      )}
    </dialog>
  );
}
