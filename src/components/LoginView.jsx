import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Eye, EyeOff, KeyRound, Copy, Check, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo.jsx';
import { apiRequest } from '../api.js';

const ROLE_TABS = [
  { id: 'student', label: 'STUDENT' },
  { id: 'faculty', label: 'FACULTY' },
  { id: 'admin', label: 'ADMIN' },
];

function generateRandomPassword(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `${prefix}-${suffix}`;
}

export function LoginView({
  initialized,
  onInitialized,
  provisionedCreds,
  onLoginSuccess,
}) {
  const [role, setRole] = useState('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // First-run 3-credential provisioning state
  const [studentPass, setStudentPass] = useState('');
  const [facultyPass, setFacultyPass] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [copiedUser, setCopiedUser] = useState(null);

  const handleAutoFillPasswords = () => {
    setStudentPass(generateRandomPassword('Std'));
    setFacultyPass(generateRandomPassword('Fac'));
    setAdminPass(generateRandomPassword('Adm'));
    setError('');
  };

  const handleApplySamePassword = () => {
    const base = studentPass || facultyPass || adminPass;
    if (!base) return;
    setStudentPass(base);
    setFacultyPass(base);
    setAdminPass(base);
    setError('');
  };

  const handleBootstrapSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (studentPass.length < 6 || facultyPass.length < 6 || adminPass.length < 6) {
      setError('Each of the 3 initial passwords must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/bootstrap', {
        method: 'POST',
        body: {
          studentPassword: studentPass,
          facultyPassword: facultyPass,
          adminPassword: adminPass,
        },
      });

      const passMap = {
        student: studentPass,
        faculty: facultyPass,
        admin: adminPass,
      };

      const creds = data.accounts.map((acc) => ({
        ...acc,
        password: passMap[acc.role],
      }));
      onInitialized(creds);
      // Pre-fill the student login for quick entry
      setRole('student');
      setUsername(creds[0]?.username || 'student@mca.edu');
      setPassword(creds[0]?.password || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to provision credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!termsAccepted) {
      setError('Please accept the Terms & Conditions to sign in.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: {
          username,
          password,
          role,
          termsAccepted,
        },
      });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredential = (cred) => {
    setRole(cred.role);
    setUsername(cred.username);
    setPassword(cred.password);
    setTermsAccepted(true);
    setError('');
  };

  const copyPassword = async (usernameKey, pass) => {
    try {
      await navigator.clipboard.writeText(pass);
      setCopiedUser(usernameKey);
      setTimeout(() => setCopiedUser(null), 1500);
    } catch {
      // Clipboard fallback not needed
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top-left brand logo */}
      <header className="px-6 sm:px-10 py-6">
        <BrandLogo />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-12">
        <AnimatePresence mode="wait">
          {!initialized ? (
            <motion.div
              key="bootstrap-card"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md bg-white border-2 border-slate-200 rounded-[28px] p-7 sm:p-9 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-lg font-bold text-slate-900">
                    Initialize 3 User Credentials
                  </h1>
                  <p className="mt-1 text-xs text-slate-600">
                    Provision the 3 starter accounts (Student, Faculty, Admin) into MongoDB.
                  </p>
                </div>
                <ShieldCheck className="w-6 h-6 text-[#2563EB] shrink-0" />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAutoFillPasswords}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" />
                  Auto-Generate 3 Passwords
                </button>
                <button
                  type="button"
                  onClick={handleApplySamePassword}
                  disabled={!studentPass && !facultyPass && !adminPass}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  Apply to All 3
                </button>
              </div>

              <form onSubmit={handleBootstrapSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold tracking-wider text-slate-700 uppercase mb-1">
                    Student — <span className="font-mono lowercase">student@mca.edu</span> (Roll: 26MX308)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={studentPass}
                    onChange={(e) => setStudentPass(e.target.value)}
                    placeholder="Enter student password (min 6 chars)"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white stdrepo-input-frame outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold tracking-wider text-slate-700 uppercase mb-1">
                    Faculty Guide (dr.ilayaraja@mca.edu)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={facultyPass}
                    onChange={(e) => setFacultyPass(e.target.value)}
                    placeholder="Enter faculty password (min 6 chars)"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white stdrepo-input-frame outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold tracking-wider text-slate-700 uppercase mb-1">
                    Administrator (admin@mca.edu)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Enter admin password (min 6 chars)"
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white stdrepo-input-frame outline-none"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  disabled={loading}
                  type="submit"
                  className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#F7A8E4] hover:bg-[#f294dc] text-white font-display font-bold tracking-wide text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'PROVISIONING...' : 'SAVE 3 CREDENTIALS'}
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="login-card"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-[440px]"
            >
              {/* Double-bordered rounded frame */}
              <div className="bg-white border-2 border-slate-200 rounded-[32px] p-1.5 shadow-sm">
                <div className="border border-slate-200 rounded-[26px] px-6 sm:px-8 py-9">
                  {/* Role tabs: STUDENT | FACULTY | ADMIN */}
                  <div className="relative flex items-center justify-between border-b-2 border-slate-900 pb-3">
                    {ROLE_TABS.map((tab) => {
                      const active = role === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setRole(tab.id);
                            setError('');
                          }}
                          className={`relative px-2 py-1 text-xs sm:text-sm font-display font-bold tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                            active ? 'text-slate-900' : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {tab.label}
                          {active && (
                            <motion.div
                              layoutId="login-role-indicator"
                              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                              className="absolute left-0 right-0 -bottom-[14px] h-[3px] bg-slate-900 rounded-full"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <form onSubmit={handleLoginSubmit} className="mt-9 space-y-6">
                    <div className="flex items-center gap-4">
                      <label
                        htmlFor="login-username"
                        className="w-24 shrink-0 text-xs font-display font-bold tracking-wider text-slate-900 uppercase whitespace-nowrap"
                      >
                        USER NAME
                      </label>
                      <input
                        id="login-username"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder={
                          role === 'student'
                            ? 'student@mca.edu or 26MX308'
                            : role === 'faculty'
                              ? 'dr.ilayaraja@mca.edu'
                              : 'admin@mca.edu'
                        }
                        className="flex-1 min-w-0 rounded-xl px-3.5 py-2 text-sm text-slate-900 bg-white stdrepo-input-frame outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-4">
                      <label
                        htmlFor="login-password"
                        className="w-24 shrink-0 text-xs font-display font-bold tracking-wider text-slate-900 uppercase whitespace-nowrap"
                      >
                        PASSWORD
                      </label>
                      <div className="relative flex-1 min-w-0">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-xl pl-3.5 pr-9 py-2 text-sm text-slate-900 bg-white stdrepo-input-frame outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <label className="flex items-center gap-3 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="w-5 h-5 rounded border-2 border-slate-500 accent-[#2563EB] cursor-pointer"
                      />
                      <span className="text-xs font-display font-semibold tracking-wider text-slate-800 uppercase">
                        TERMS & CONDITIONS
                      </span>
                    </label>

                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                      >
                        {error}
                      </motion.p>
                    )}

                    <div className="pt-2 flex justify-center">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        disabled={loading}
                        type="submit"
                        className="w-56 py-3 px-7 rounded-full bg-[#F7A8E4] hover:bg-[#f393dc] text-white font-display font-bold tracking-wider text-sm flex items-center justify-center gap-3 transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <span>{loading ? 'SIGNING IN...' : 'LOGIN'}</span>
                        <ArrowRight className="w-5 h-5 stroke-[2.2]" />
                      </motion.button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Session-scoped quick-fill card for the 3 provisioned credentials */}
              {provisionedCreds.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mt-5 border border-slate-200 rounded-2xl p-4 bg-slate-50/80"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <p className="text-[11px] font-bold tracking-wider text-slate-600 uppercase">
                      3 Provisioned Credentials
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const text = provisionedCreds
                          .map(
                            (c) =>
                              `${c.role.toUpperCase()} (${c.fullName})\nUsername: ${c.username}${c.rollNo ? ` (or ${c.rollNo})` : ''}\nPassword: ${c.password}\n`
                          )
                          .join('\n');
                        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'stdrepo_credentials.txt';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        URL.revokeObjectURL(url);
                      }}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Save .txt
                    </button>
                  </div>
                  <div className="space-y-2">
                    {provisionedCreds.map((cred) => (
                      <div
                        key={cred.username}
                        className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {cred.fullName}{' '}
                            <span className="text-slate-500 font-normal">({cred.role})</span>
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 truncate">
                            {cred.username} · {cred.password}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyPassword(cred.username, cred.password)}
                            title="Copy password"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            {copiedUser === cred.username ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => fillCredential(cred)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold cursor-pointer"
                          >
                            Use
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
