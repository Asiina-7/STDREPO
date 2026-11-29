import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, User as UserIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo.jsx';

export function TopNav({ user, activeTab, onSelectTab, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems =
    user.role === 'admin'
      ? [
          { id: 'discover', label: 'DISCOVER' },
          { id: 'admin_users', label: 'USER CREDENTIALS' },
          { id: 'admin_tasks', label: 'TASKS & CATEGORIES' },
        ]
      : user.role === 'faculty'
        ? [
            { id: 'discover', label: 'DISCOVER' },
            { id: 'quality_gate', label: 'QUALITY GATE' },
            { id: 'tasks', label: 'PROJECT STATUS' },
          ]
        : [
            { id: 'discover', label: 'DISCOVER' },
            { id: 'upload', label: 'UPLOAD PROJECT' },
            { id: 'tasks', label: 'PROJECT STATUS' },
          ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-4">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 sm:gap-8">
        {/* Left: Brand */}
        <BrandLogo />

        {/* Center: Signature 3-pill offset-shadow navigation buttons */}
        <nav
          aria-label="Primary portal navigation"
          className="flex flex-wrap items-center justify-center gap-3 sm:gap-5"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                onClick={() => onSelectTab(item.id)}
                className={`stdrepo-nav-pill px-5 sm:px-7 py-2.5 rounded-full border-2 border-slate-900 font-display text-xs sm:text-sm font-bold tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#84D2C5] text-white'
                    : 'bg-[#F7A8E4] text-white hover:bg-[#f495de]'
                }`}
              >
                {item.label}
              </motion.button>
            );
          })}
        </nav>

        {/* Right: User avatar */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-3 rounded-full pr-2 py-1 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <div className="hidden md:block text-right">
              <div className="text-xs font-bold text-slate-900 leading-tight whitespace-nowrap">
                {user.fullName}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                {user.role === 'faculty' ? 'FACULTY GUIDE' : user.role}
              </div>
            </div>
            {/* Plum/Pink user avatar circle */}
            <div className="w-11 h-11 rounded-full bg-[#9D4E89] flex items-center justify-center relative overflow-hidden border border-slate-200 shrink-0">
              <div className="w-4 h-4 rounded-full bg-white mb-2.5" />
              <div className="w-8 h-5 rounded-t-full bg-[#FBCFE8] absolute -bottom-1" />
            </div>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-lg p-3 z-40"
              >
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{user.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.username}</p>
                  </div>
                </div>
                <div className="py-2 text-[11px] text-slate-600 space-y-0.5">
                  <div>
                    Role: <span className="font-semibold uppercase">{user.role}</span>
                  </div>
                  {user.rollNo && (
                    <div>
                      Roll No: <span className="font-mono font-medium">{user.rollNo}</span>
                    </div>
                  )}
                  {user.batch && <div>Batch: {user.batch}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full mt-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
