import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { ClipboardPlus, Trash2, FolderPlus } from 'lucide-react';
import { apiRequest } from '../api.js';

export function AdminTasksCategoriesView({
  token,
  categories,
  onCategoriesUpdated,
}) {
  const [tasks, setTasks] = useState([]);
  const [standardUsers, setStandardUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Assign task form
  const [assignedTo, setAssignedTo] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [plannedTimeline, setPlannedTimeline] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [remarks, setRemarks] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Category creation form
  const [catType, setCatType] = useState('domain');
  const [catName, setCatName] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, usersRes] = await Promise.all([
        apiRequest('/api/tasks', { token }),
        apiRequest('/api/admin/users', { token }),
      ]);
      setTasks(tasksRes.tasks);
      const nonAdminUsers = usersRes.users.filter((u) => u.role !== 'admin' && u.isActive);
      setStandardUsers(nonAdminUsers);
      if (nonAdminUsers.length > 0 && !assignedTo) {
        setAssignedTo(nonAdminUsers[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [token, assignedTo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignTask = async (e) => {
    e.preventDefault();
    setError('');
    setAssigning(true);
    try {
      await apiRequest('/api/admin/tasks', {
        method: 'POST',
        token,
        body: {
          assignedTo,
          title,
          description,
          plannedTimeline,
          priority,
          remarks,
        },
      });
      setTitle('');
      setDescription('');
      setPlannedTimeline('');
      setRemarks('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign task.');
    } finally {
      setAssigning(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId, status) => {
    try {
      await apiRequest(`/api/admin/tasks/${encodeURIComponent(taskId)}`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await loadData();
    } catch {
      // ignore
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await apiRequest(`/api/admin/tasks/${encodeURIComponent(taskId)}`, {
        method: 'DELETE',
        token,
      });
      await loadData();
    } catch {
      // ignore
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setError('');
    setAddingCat(true);
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        token,
        body: { type: catType, name: catName.trim() },
      });
      setCatName('');
      onCategoriesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await apiRequest(`/api/admin/categories/${encodeURIComponent(catId)}`, {
        method: 'DELETE',
        token,
      });
      onCategoriesUpdated();
    } catch {
      // ignore
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      {error && (
        <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assign Task to Standard User */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2">
            <ClipboardPlus className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Assign Task to User
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Standard users (Students & Faculty) can only view tasks explicitly assigned to them.
          </p>

          <form onSubmit={handleAssignTask} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign To (Student / Faculty) *
              </label>
              <select
                required
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
              >
                {standardUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.role} · {u.username})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Task Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Submit Final UML Diagram & Report PDF"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Planned Timeline *
                </label>
                <input
                  type="text"
                  required
                  value={plannedTimeline}
                  onChange={(e) => setPlannedTimeline(e.target.value)}
                  placeholder="e.g., Due Dec 10, 2026"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description *
              </label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specify task deliverables..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Remarks (Optional)
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Additional guidance..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              disabled={assigning}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {assigning ? 'Assigning Task...' : 'Assign Task'}
            </button>
          </form>
        </motion.div>

        {/* Right: Category Management */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              System Categories & Academic Batches
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Manage Domains, Tech Stacks, Batches, Academic Years, and Application Sectors.
          </p>

          <form onSubmit={handleAddCategory} className="mt-5 flex flex-wrap gap-2">
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#2563EB]"
            >
              <option value="domain">Domain</option>
              <option value="techStack">Tech Stack</option>
              <option value="batch">Academic Batch</option>
              <option value="academicYear">Academic Year</option>
              <option value="sector">Application Sector</option>
            </select>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category label..."
              className="flex-1 min-w-[160px] rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={addingCat}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Add
            </button>
          </form>

          <div className="mt-5 space-y-2 max-h-72 overflow-y-auto pr-1">
            {(categories?.[catType] || []).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs"
              >
                <span className="font-medium text-slate-800">{item.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* All Departmental Tasks Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900">
            All Assigned Departmental Tasks
          </h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {tasks.length} total tasks
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-3 px-5">Task</th>
                <th className="py-3 px-4">Assigned User</th>
                <th className="py-3 px-4">Timeline</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Loading tasks...
                  </td>
                </tr>
              ) : (
                tasks.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-slate-900">{t.title}</div>
                      <div className="text-[11px] text-slate-500">{t.description}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800">{t.assignedToName}</span>
                      <span className="ml-1.5 text-[11px] text-slate-500 uppercase">
                        ({t.assignedToRole})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                      {t.plannedTimeline}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          handleUpdateTaskStatus(t.id, e.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-[#2563EB]"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(t.id)}
                        className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
