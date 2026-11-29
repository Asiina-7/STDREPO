import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, CheckCircle2, Clock, CircleDashed } from 'lucide-react';
import { apiRequest } from '../api.js';

const TASK_STATUS_STYLE = {
  Completed: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  'In Progress': 'text-sky-700 bg-sky-50 border-sky-200',
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
};

const PRIORITY_STYLE = {
  High: 'text-red-700',
  Medium: 'text-amber-700',
  Low: 'text-slate-600',
};

export function AssignedTasksView({ token, user }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiRequest('/api/tasks', { token })
      .then((res) => {
        if (mounted) {
          setTasks(res.tasks);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load assigned tasks.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const pendingCount = tasks.filter((t) => t.status === 'Pending').length;
  const completionRatio = tasks.length > 0 ? completedCount / tasks.length : 0;

  const filteredTasks =
    statusFilter === 'All' ? tasks : tasks.filter((t) => t.status === statusFilter);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Header & Read-Only Scope Notice */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            My Assigned Project Tasks & Timeline
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Showing deliverables and milestones assigned specifically to{' '}
            <span className="font-semibold text-slate-800">{user.fullName}</span>.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 shrink-0">
          <Lock className="w-3.5 h-3.5 text-slate-500" />
          View-Only Access · Managed by Admin
        </div>
      </motion.div>

      {/* Progress Strip & Animated Completion Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.03 }}
          className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Completed Tasks
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
              {completedCount}
            </div>
          </div>
          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.06 }}
          className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              In Progress
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-sky-700 tabular-nums">
              {inProgressCount}
            </div>
          </div>
          <Clock className="w-6 h-6 text-sky-600" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.09 }}
          className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Pending Milestones
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
              {pendingCount}
            </div>
          </div>
          <CircleDashed className="w-6 h-6 text-amber-600" />
        </motion.div>
      </div>

      {/* Animated Progress Bar & Segmented Status Filter */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-slate-700">Assigned Milestone Completion</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {Math.round(completionRatio * 100)}% ({completedCount}/{tasks.length})
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: completionRatio }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-[#84D2C5] rounded-full"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
          {['All', 'Pending', 'In Progress', 'Completed'].map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="task-filter-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 bg-white rounded-lg shadow-xs"
                  />
                )}
                <span className="relative z-10">{status}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {/* Tasks Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, delay: 0.06 }}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-3.5 px-4 w-16">S. No.</th>
                <th className="py-3.5 px-4">Activity / Assigned Task</th>
                <th className="py-3.5 px-4">Planned Timeline</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Assigned By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading assigned tasks...
                  </td>
                </tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No tasks match this filter for your account.
                  </td>
                </tr>
              ) : (
                <AnimatePresence initial={false}>
                  {filteredTasks.map((task, idx) => (
                    <motion.tr
                      key={task.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.18) }}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-500 tabular-nums">
                        {task.stepNumber ?? idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{task.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{task.description}</div>
                        {task.remarks && (
                          <div className="text-[11px] text-slate-600 mt-1">
                            Note: {task.remarks}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap tabular-nums">
                        {task.plannedTimeline}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`font-semibold ${PRIORITY_STYLE[task.priority] || ''}`}>
                          {task.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold ${
                            TASK_STATUS_STYLE[task.status] || ''
                          }`}
                        >
                          {task.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {task.assignedByName}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Official Department Archival Team Credit */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-semibold text-slate-800">
            PSG College of Technology · Department of Computer Applications (26MX17)
          </span>
          <span className="mx-2 text-slate-300">|</span>
          <span>Team 6: 26MX301 Abirami D · 26MX308 Asina P · 26MX322 Kalarani R</span>
        </div>
        <div className="font-semibold text-slate-800">Faculty Guide: Dr. Ilayaraja N</div>
      </div>
    </section>
  );
}
