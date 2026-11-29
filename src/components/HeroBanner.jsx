import { motion } from 'motion/react';

export function HeroBanner({ stats }) {
  const items = [
    { label: 'ARCHIVED PROJECTS', value: stats ? String(stats.archivedProjects) : '—' },
    { label: 'FACULTY GUIDES', value: stats ? String(stats.facultyGuides) : '—' },
    { label: 'ACADEMIC BATCHES', value: stats ? String(stats.academicBatches) : '—' },
    { label: 'FACULTY VERIFIED', value: stats ? `${stats.verifiedRate}%` : '—' },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="border-b border-slate-200 bg-slate-50/70 py-8 px-4 sm:px-6"
    >
      <div className="max-w-5xl mx-auto text-center">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
          Department of Computer Applications
        </p>
        <h1 className="mt-2.5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
          Centralized Academic Project{' '}
          <span className="inline-block bg-[#2563EB] text-white px-2.5 py-0.5 rounded-md">
            Repository
          </span>
        </h1>
        <p className="mt-2.5 text-sm text-slate-600 max-w-2xl mx-auto">
          Discover, archive, and cross-reference verified MCA capstone and mini-projects.
        </p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
          {items.map((item) => (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-xl py-3 px-4 text-center"
            >
              <div className="font-display text-xl font-bold text-slate-900 tabular-nums">
                {item.value}
              </div>
              <div className="mt-0.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
