import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import IssueCard from '../components/IssueCard';
import IssueFormModal from '../components/IssueFormModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

const STATUS_OPTIONS = ['All', 'Open', 'In Progress', 'Resolved'];
const PRIORITY_OPTIONS = ['All', 'Low', 'Medium', 'High'];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;

      const { data } = await api.get('/api/issues', { params });
      setIssues(data.issues || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIssues();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchIssues]);

  async function handleLogout() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to log out.'));
    }
  }

  function openCreateModal() {
    setEditingIssue(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(issue) {
    setEditingIssue(issue);
    setFormError('');
    setFormOpen(true);
  }

  function closeFormModal() {
    setFormOpen(false);
    setEditingIssue(null);
    setFormError('');
  }

  async function handleFormSubmit(payload) {
    setFormSubmitting(true);
    setFormError('');
    try {
      if (editingIssue) {
        const { data } = await api.put(`/api/issues/${editingIssue._id}`, payload);
        setIssues((prev) =>
          prev.map((item) => (item._id === editingIssue._id ? data.issue : item))
        );
      } else {
        await api.post('/api/issues', payload);
        await fetchIssues();
      }
      closeFormModal();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save issue.'));
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/issues/${deleteTarget._id}`);
      setIssues((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete issue.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold tracking-tight text-slate-900">
              isuTracker
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">{user?.name}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Issues</h1>
            <p className="text-sm text-slate-600">Track, filter, and manage your reported issues.</p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + New Issue
          </button>
        </div>

        <section
          aria-label="Filter issues"
          className="mb-6 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-6">
            <label htmlFor="search-issues" className="sr-only">
              Search by title
            </label>
            <input
              id="search-issues"
              type="search"
              enterKeyHint="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search issues by title..."
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="filter-status" className="sr-only">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  Status: {status}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="filter-priority" className="sr-only">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {PRIORITY_OPTIONS.map((priority) => (
                <option key={priority} value={priority}>
                  Priority: {priority}
                </option>
              ))}
            </select>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Loading issues...
          </div>
        ) : issues.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white py-12 text-center">
            <p className="text-sm font-medium text-slate-900">No issues found</p>
            <p className="mt-1 text-sm text-slate-500">
              {search || statusFilter !== 'All' || priorityFilter !== 'All'
                ? 'Try adjusting your search or filter criteria.'
                : 'Create your first issue to get started.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {issues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                onEdit={openEditModal}
                onDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </div>
        )}
      </main>

      <IssueFormModal
        open={formOpen}
        issue={editingIssue}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
        submitting={formSubmitting}
        error={formError}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        issue={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}
