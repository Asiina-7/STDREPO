import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Bookmark,
  ExternalLink,
  FileDown,
  X,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { apiRequest, downloadProjectReport } from '../api.js';

const STATUS_STYLE = {
  Approved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  'Pending Review': 'text-amber-700 bg-amber-50 border-amber-200',
  'Needs Revision': 'text-sky-700 bg-sky-50 border-sky-200',
  Rejected: 'text-red-700 bg-red-50 border-red-200',
};

export function DiscoverView({
  token,
  user,
  categories,
  onBookmarksUpdated,
}) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & multi-category filter state
  const [q, setQ] = useState('');
  const [domain, setDomain] = useState('All Domains');
  const [techStack, setTechStack] = useState('All Technologies');
  const [guideName, setGuideName] = useState('All Faculty Guides');
  const [batch, setBatch] = useState('All Batches');
  const [projectType, setProjectType] = useState('All Types');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [selectedProject, setSelectedProject] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (domain !== 'All Domains') params.set('domain', domain);
      if (techStack !== 'All Technologies') params.set('techStack', techStack);
      if (guideName !== 'All Faculty Guides') params.set('guideName', guideName);
      if (batch !== 'All Batches') params.set('batch', batch);
      if (projectType !== 'All Types') params.set('projectType', projectType);
      if (bookmarkedOnly) params.set('bookmarkedOnly', 'true');

      const data = await apiRequest(`/api/projects?${params.toString()}`, { token });
      setProjects(data.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search projects.');
    } finally {
      setLoading(false);
    }
  }, [token, q, domain, techStack, guideName, batch, projectType, bookmarkedOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchProjects]);

  const resetFilters = () => {
    setQ('');
    setDomain('All Domains');
    setTechStack('All Technologies');
    setGuideName('All Faculty Guides');
    setBatch('All Batches');
    setProjectType('All Types');
    setBookmarkedOnly(false);
  };

  const handleToggleBookmark = async (projectId) => {
    try {
      const res = await apiRequest(`/api/projects/${encodeURIComponent(projectId)}/bookmark`, {
        method: 'POST',
        token,
      });
      onBookmarksUpdated(res.bookmarkedProjects);
      if (bookmarkedOnly) {
        fetchProjects();
      }
    } catch {
      // ignore transient error
    }
  };

  const handleDownloadPdf = async (project) => {
    setDownloadingId(project.id);
    try {
      await downloadProjectReport(
        project.id,
        project.reportOriginalName || `${project.title}.pdf`,
        token
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Filters Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
              <SlidersHorizontal className="w-4 h-4 text-slate-600" />
              Filters
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-blue-700 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset All
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Domain</label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="All Domains">All Domains</option>
              {(categories?.domain || []).map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tech Stack
            </label>
            <select
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="All Technologies">All Technologies</option>
              {(categories?.techStack || []).map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Supervising Guide
            </label>
            <select
              value={guideName}
              onChange={(e) => setGuideName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="All Faculty Guides">All Faculty Guides</option>
              {(categories?.guides || []).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Academic Batch
            </label>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="All Batches">All Batches</option>
              {(categories?.batch || []).map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Project Type
            </label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="All Types">All Types</option>
              <option value="Capstone">Capstone</option>
              <option value="Mini Project">Mini Project</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 pt-2 border-t border-slate-100 cursor-pointer">
            <input
              type="checkbox"
              checked={bookmarkedOnly}
              onChange={(e) => setBookmarkedOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-[#2563EB]"
            />
            <span className="text-xs font-semibold text-slate-700">Saved Bookmarks Only</span>
          </label>
        </aside>

        {/* Right Search & Project Cards Grid */}
        <div className="flex-1 min-w-0 w-full">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title, keywords, abstract, or technology..."
              className="w-full bg-white border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#2563EB] transition-colors"
            />
          </div>

          {error && (
            <div className="mt-4 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-5 h-60 animate-pulse"
                >
                  <div className="h-4 w-24 bg-slate-100 rounded mb-4" />
                  <div className="h-5 w-3/4 bg-slate-100 rounded mb-3" />
                  <div className="h-12 w-full bg-slate-100 rounded mb-4" />
                  <div className="h-4 w-1/2 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="mt-5 bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="font-display font-bold text-slate-900 text-base">
                No matching projects found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing a filter or adjusting your search keywords.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
            >
              {projects.map((project, index) => {
                const isBookmarked = user.bookmarkedProjects.includes(project.id);
                return (
                  <motion.article
                    key={project.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(index * 0.04, 0.25),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    whileHover={{ y: -2 }}
                    className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold tracking-wider text-indigo-700 uppercase">
                          {project.projectType === 'Capstone' ? 'CAPSTONE' : 'MINI PROJECT'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              STATUS_STYLE[project.status] || 'text-slate-700 bg-slate-50'
                            }`}
                          >
                            {project.status}
                          </span>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.85 }}
                            onClick={() => handleToggleBookmark(project.id)}
                            aria-label={
                              isBookmarked ? 'Remove bookmark' : 'Bookmark project'
                            }
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                              isBookmarked
                                ? 'text-[#2563EB] bg-blue-50'
                                : 'text-slate-400 hover:text-slate-700'
                            }`}
                          >
                            <motion.span
                              key={isBookmarked ? 'saved' : 'unsaved'}
                              initial={{ scale: 0.8 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                              className="inline-flex"
                            >
                              <Bookmark
                                className="w-4 h-4"
                                fill={isBookmarked ? 'currentColor' : 'none'}
                              />
                            </motion.span>
                          </motion.button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="mt-3 text-left w-full group cursor-pointer"
                      >
                        <h3 className="font-display font-bold text-base text-slate-900 group-hover:text-[#2563EB] transition-colors leading-snug">
                          {project.title}
                        </h3>
                      </button>

                      <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {project.abstract}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600">
                        {project.techStack.slice(0, 4).map((tech, i) => (
                          <span key={tech}>
                            {tech}
                            {i < Math.min(project.techStack.length, 4) - 1 && (
                              <span className="ml-1.5 text-slate-300" aria-hidden="true">
                                ·
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">Domain:</span>
                        <span className="font-semibold text-slate-800 truncate">
                          {project.domain}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">Guide:</span>
                        <span className="font-semibold text-slate-800 truncate">
                          {project.guideName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">Batch:</span>
                        <span className="font-mono font-medium text-slate-700 tabular-nums">
                          {project.batch}
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xl max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-indigo-700 uppercase">
                      {selectedProject.projectType}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                        STATUS_STYLE[selectedProject.status] || ''
                      }`}
                    >
                      {selectedProject.status}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                    {selectedProject.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div>
                  <span className="text-slate-400 block">Domain</span>
                  <span className="font-semibold text-slate-900">{selectedProject.domain}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Application Sector</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProject.applicationSector}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Supervising Guide</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProject.guideName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Submitted By</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProject.studentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Academic Batch</span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    {selectedProject.batch}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Tech Stack</span>
                  <span className="font-semibold text-slate-900">
                    {selectedProject.techStack.join(', ')}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Abstract & Summary
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedProject.abstract}
                </p>
              </div>

              <div className="mt-5 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div className="text-xs font-bold text-slate-700">Faculty Feedback</div>
                <p className="mt-1 text-xs text-slate-600">{selectedProject.facultyFeedback}</p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-3">
                  {selectedProject.repositoryUrl && (
                    <a
                      href={selectedProject.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Source Repository
                    </a>
                  )}
                  {selectedProject.hasReport && (
                    <button
                      type="button"
                      disabled={downloadingId === selectedProject.id}
                      onClick={() => handleDownloadPdf(selectedProject)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      {downloadingId === selectedProject.id ? 'Downloading...' : 'Download Report PDF'}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleBookmark(selectedProject.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Bookmark
                    className="w-3.5 h-3.5 text-[#2563EB]"
                    fill={user.bookmarkedProjects.includes(selectedProject.id) ? 'currentColor' : 'none'}
                  />
                  {user.bookmarkedProjects.includes(selectedProject.id) ? 'Saved' : 'Save Bookmark'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
