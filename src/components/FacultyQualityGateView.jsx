import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Check, ExternalLink, FileDown } from 'lucide-react';
import { apiRequest, downloadProjectReport } from '../api.js';

export function FacultyQualityGateView({ token, user, onReviewSaved }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [error, setError] = useState('');

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/projects', { token });
      setProjects(data.projects);
      const nextDrafts = {};
      for (const p of data.projects) {
        nextDrafts[p.id] = {
          status: p.status,
          feedback: p.facultyFeedback,
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load submissions.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const handleSaveEvaluation = async (projectId) => {
    const draft = drafts[projectId];
    if (!draft) return;

    setSavingId(projectId);
    setError('');
    try {
      await apiRequest(`/api/projects/${encodeURIComponent(projectId)}/review`, {
        method: 'PATCH',
        token,
        body: {
          status: draft.status,
          facultyFeedback: draft.feedback,
        },
      });
      setSavedId(projectId);
      setTimeout(() => setSavedId((curr) => (curr === projectId ? null : curr)), 1800);
      await loadSubmissions();
      onReviewSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save review.');
    } finally {
      setSavingId(null);
    }
  };

  const filtered = projects.filter((p) => {
    if (filterMode === 'mine') {
      return p.guideName.toLowerCase().includes(user.fullName.toLowerCase().replace('dr. ', ''));
    }
    if (filterMode === 'pending') {
      return p.status === 'Pending Review' || p.status === 'Needs Revision';
    }
    return true;
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Faculty Review Quality Gate
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Review repository similarity estimates alongside each submission. They are not AI
              writing detection or proof of plagiarism.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            {[
              { id: 'all', label: 'All Submissions' },
              { id: 'mine', label: 'Assigned to Me' },
              { id: 'pending', label: 'Needs Action' },
            ].map((tab) => {
              const active = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="qg-filter-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-lg shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="m-4 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-3.5 px-5">Title & Details</th>
                <th className="py-3.5 px-4">Student & Batch</th>
                <th className="py-3.5 px-4">Guide</th>
                <th className="py-3.5 px-4 min-w-[190px]">Repository Audit</th>
                <th className="py-3.5 px-4 min-w-[280px]">Status & Feedback Comments</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading submissions for evaluation...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No project submissions match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => {
                  const draft = drafts[proj.id] || {
                    status: proj.status,
                    feedback: proj.facultyFeedback,
                  };
                  return (
                    <tr key={proj.id} className="align-top hover:bg-slate-50/50">
                      <td className="py-4 px-5">
                        <div className="font-display font-bold text-sm text-slate-900">
                          {proj.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {proj.domain} · {proj.projectType}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          {proj.repositoryUrl && (
                            <a
                              href={proj.repositoryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Source Repo
                            </a>
                          )}
                          {proj.hasReport && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadProjectReport(
                                  proj.id,
                                  proj.reportOriginalName || `${proj.title}.pdf`,
                                  token
                                )
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                            >
                              <FileDown className="w-3 h-3" />
                              Report PDF
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{proj.studentName}</div>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {proj.batch}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                        {proj.guideName}
                      </td>

                      <td className="py-4 px-4">
                        {proj.originalityScore === null || proj.originalityScore === undefined ? (
                          <span className="text-slate-400">Not audited</span>
                        ) : (
                          <div>
                            <div className="font-semibold text-slate-800">
                              Originality estimate: {proj.originalityScore}%
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {proj.similarityScore}% archive similarity
                            </div>
                            {proj.matchedProjectTitle && (
                              <div className="mt-1 text-[11px] text-amber-800">
                                Closest match: {proj.matchedProjectTitle}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 space-y-2">
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [proj.id]: {
                                ...draft,
                                status: e.target.value,
                              },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#2563EB]"
                        >
                          <option value="Pending Review">Pending Review</option>
                          <option value="Approved">Approved</option>
                          <option value="Needs Revision">Needs Revision</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [proj.id]: {
                                ...draft,
                                feedback: e.target.value,
                              },
                            }))
                          }
                          placeholder="Enter review comments..."
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
                        />
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          disabled={savingId === proj.id}
                          onClick={() => handleSaveEvaluation(proj.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          {savedId === proj.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Saved
                            </>
                          ) : savingId === proj.id ? (
                            'Saving...'
                          ) : (
                            'Save'
                          )}
                        </motion.button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </section>
  );
}
