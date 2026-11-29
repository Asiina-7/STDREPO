import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CloudUpload,
  FileText,
  RefreshCw,
  X,
  CheckCircle2,
  Search,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../api.js';

const STATUS_STYLE = {
  Approved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  'Pending Review': 'text-amber-700 bg-amber-50 border-amber-200',
  'Needs Revision': 'text-sky-700 bg-sky-50 border-sky-200',
  Rejected: 'text-red-700 bg-red-50 border-red-200',
};

export function UploadProjectView({
  token,
  categories,
  onProjectSubmitted,
}) {
  const [myProjects, setMyProjects] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState('');
  const [projectType, setProjectType] = useState('Capstone');
  const [guideName, setGuideName] = useState('');
  const [batch, setBatch] = useState('2026-2028');
  const [applicationSector, setApplicationSector] = useState('');
  const [techStack, setTechStack] = useState('');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [abstract, setAbstract] = useState('');
  const [reportFile, setReportFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [checkingOriginality, setCheckingOriginality] = useState(false);
  const [originalityAudit, setOriginalityAudit] = useState(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Revision modal state
  const [revisingProject, setRevisingProject] = useState(null);
  const [revTitle, setRevTitle] = useState('');
  const [revTechStack, setRevTechStack] = useState('');
  const [revRepoUrl, setRevRepoUrl] = useState('');
  const [revAbstract, setRevAbstract] = useState('');
  const [savingRevision, setSavingRevision] = useState(false);

  const loadMySubmissions = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await apiRequest('/api/projects?mineOnly=true', { token });
      setMyProjects(data.projects);
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  useEffect(() => {
    loadMySubmissions();
  }, [loadMySubmissions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!title.trim() || !domain || !guideName || !batch || !techStack.trim() || !abstract.trim()) {
      setFormError('Please fill out all required fields marked with *.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('domain', domain);
      formData.append('projectType', projectType);
      formData.append('guideName', guideName);
      formData.append('batch', batch);
      formData.append('applicationSector', applicationSector || 'Academic Research');
      formData.append('techStack', techStack.trim());
      formData.append('repositoryUrl', repositoryUrl.trim());
      formData.append('abstract', abstract.trim());
      if (reportFile) {
        formData.append('reportPdf', reportFile);
      }

      const submission = await apiRequest('/api/projects', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });

      setOriginalityAudit(submission.project.audit);
      setTitle('');
      setDomain('');
      setGuideName('');
      setApplicationSector('');
      setTechStack('');
      setRepositoryUrl('');
      setAbstract('');
      setReportFile(null);
      setFormSuccess(
        `Deliverable submitted for faculty review. Archive originality estimate: ${submission.project.audit.originalityScore}%.`
      );
      await loadMySubmissions();
      onProjectSubmitted();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOriginalityCheck = async () => {
    setFormError('');
    setFormSuccess('');
    setCheckingOriginality(true);
    try {
      const result = await apiRequest('/api/projects/originality-check', {
        method: 'POST',
        token,
        body: { title: title.trim(), abstract: abstract.trim() },
      });
      setOriginalityAudit(result.audit);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to check archive similarity.');
    } finally {
      setCheckingOriginality(false);
    }
  };

  const openRevision = (proj) => {
    setRevisingProject(proj);
    setRevTitle(proj.title);
    setRevTechStack(proj.techStack.join(', '));
    setRevRepoUrl(proj.repositoryUrl);
    setRevAbstract(proj.abstract);
  };

  const handleSaveRevision = async (e) => {
    e.preventDefault();
    if (!revisingProject) return;
    setSavingRevision(true);
    try {
      await apiRequest(`/api/projects/${encodeURIComponent(revisingProject.id)}`, {
        method: 'PUT',
        token,
        body: {
          title: revTitle,
          techStack: revTechStack,
          repositoryUrl: revRepoUrl,
          abstract: revAbstract,
        },
      });
      setRevisingProject(null);
      await loadMySubmissions();
      onProjectSubmitted();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to resubmit revision.');
    } finally {
      setSavingRevision(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload Project for Archival */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Upload Project for Archival
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Submit your complete project deliverables, domain, tech stack, and select your faculty
            guide for evaluation.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setOriginalityAudit(null);
                }}
                placeholder="e.g., Automated Clinical Triage Pipeline using NLP"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Domain *
                </label>
                <select
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                >
                  <option value="">Select Domain</option>
                  {(categories?.domain || []).map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Project Type *
                </label>
                <select
                  required
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                >
                  <option value="Capstone">Final Year Capstone</option>
                  <option value="Mini Project">Mini Project</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Supervising Faculty Guide *
                </label>
                <select
                  required
                  value={guideName}
                  onChange={(e) => setGuideName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                >
                  <option value="">Select Faculty Guide</option>
                  {(categories?.guides || []).map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Academic Batch *
                </label>
                <select
                  required
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                >
                  {(categories?.batch || []).map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Application Sector *
                </label>
                <select
                  required
                  value={applicationSector}
                  onChange={(e) => setApplicationSector(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
                >
                  <option value="">Select Application Sector</option>
                  {(categories?.sector || []).map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Source Repository Link (GitHub)
                </label>
                <input
                  type="url"
                  value={repositoryUrl}
                  onChange={(e) => setRepositoryUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tech Stack (Comma-separated) *
              </label>
              <input
                type="text"
                required
                value={techStack}
                onChange={(e) => setTechStack(e.target.value)}
                placeholder="e.g., Python, React, FastAPI, MongoDB"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Project Report (PDF, max 10 MB)
              </label>
              <label className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 hover:bg-slate-50 px-4 py-2.5 text-xs text-slate-600 cursor-pointer">
                <span className="inline-flex items-center gap-2 truncate">
                  <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                  {reportFile ? reportFile.name : 'Choose PDF documentation file...'}
                </span>
                <span className="font-semibold text-[#2563EB] shrink-0">Browse</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Abstract / Project Summary *
              </label>
              <textarea
                required
                rows={4}
                value={abstract}
                onChange={(e) => {
                  setAbstract(e.target.value);
                  setOriginalityAudit(null);
                }}
                placeholder="Provide a concise summary..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] resize-y"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-800">Repository originality audit</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    Compares title and abstract with projects already in this repository. This is
                    not an AI-writing detector or a misconduct finding.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={checkingOriginality || submitting || !title.trim() || !abstract.trim()}
                  onClick={handleOriginalityCheck}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                  {checkingOriginality ? 'Checking...' : 'Check repository'}
                </button>
              </div>
              {originalityAudit && (
                <div
                  className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                    originalityAudit.similarityScore >= 20
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {originalityAudit.similarityScore >= 20 ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <div>
                    <p className="font-bold">
                      Repository originality estimate: {originalityAudit.originalityScore}% ·
                      similarity: {originalityAudit.similarityScore}%
                    </p>
                    {originalityAudit.matchedProjectTitle ? (
                      <p className="mt-0.5">
                        Closest archive match: {originalityAudit.matchedProjectTitle}
                      </p>
                    ) : (
                      <p className="mt-0.5">No close match found in the project archive.</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {formError}
              </p>
            )}

            {formSuccess && (
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {formSuccess}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.99 }}
              disabled={submitting}
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-display font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              {submitting ? 'Submitting Deliverable...' : 'Submit Deliverable for Review'}
            </motion.button>
          </form>
        </motion.div>

        {/* Right: My Submission Status & Feedback */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            My Submission Status & Feedback
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Track evaluations and faculty comments.
          </p>

          <div className="mt-5 space-y-3.5">
            {loadingList ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : myProjects.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                You have not submitted any project deliverables yet.
              </div>
            ) : (
              myProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-900">
                        {proj.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Guide: {proj.guideName}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold shrink-0 ${
                        STATUS_STYLE[proj.status] || ''
                      }`}
                    >
                      {proj.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 text-xs text-slate-700">
                    <span className="font-bold text-slate-800">Faculty Feedback: </span>
                    {proj.facultyFeedback}
                  </div>

                  {proj.originalityScore !== null && proj.originalityScore !== undefined && (
                    <p className="text-[11px] text-slate-500">
                      Repository originality estimate: {proj.originalityScore}% · Similarity:{' '}
                      {proj.similarityScore}%
                      {proj.matchedProjectTitle && ` · Closest match: ${proj.matchedProjectTitle}`}
                    </p>
                  )}

                  {(proj.status === 'Needs Revision' || proj.status === 'Rejected') && (
                    <button
                      type="button"
                      onClick={() => openRevision(proj)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-blue-700 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Revise & Resubmit Entry
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Revise & Resubmit Modal */}
      <AnimatePresence>
        {revisingProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setRevisingProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Revise Project Submission
                </h3>
                <button
                  type="button"
                  onClick={() => setRevisingProject(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Faculty remarks: {revisingProject.facultyFeedback}
              </p>

              <form onSubmit={handleSaveRevision} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Title
                  </label>
                  <input
                    type="text"
                    required
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tech Stack
                  </label>
                  <input
                    type="text"
                    required
                    value={revTechStack}
                    onChange={(e) => setRevTechStack(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Repository Link
                  </label>
                  <input
                    type="url"
                    value={revRepoUrl}
                    onChange={(e) => setRevRepoUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Updated Abstract
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={revAbstract}
                    onChange={(e) => setRevAbstract(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRevisingProject(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingRevision}
                    className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {savingRevision ? 'Resubmitting...' : 'Resubmit for Review'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
