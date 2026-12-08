import { useEffect, useId, useRef } from 'react';

export default function ConfirmDeleteModal({ open, issue, onCancel, onConfirm, deleting }) {
  const dialogRef = useRef(null);
  const titleId = useId();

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
      onClose={onCancel}
      className="m-auto w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-lg"
    >
      <h1 id={titleId} className="text-base font-semibold text-slate-900">
        Delete issue?
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Are you sure you want to delete{' '}
        <span className="font-medium text-slate-900">&ldquo;{issue?.title}&rdquo;</span>? This
        action cannot be undone.
      </p>

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          disabled={deleting}
          className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {deleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </dialog>
  );
}
