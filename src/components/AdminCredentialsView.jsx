import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  UserPlus,
  Upload,
  FileSpreadsheet,
  KeyRound,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { apiRequest } from '../api.js';

function parseCsvCredentials(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const startIndex = firstLower.includes('username') && firstLower.includes('password') ? 1 : 0;

  return lines.slice(startIndex).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    return {
      username: cols[0] || '',
      fullName: cols[1] || '',
      email: cols[2] || cols[0] || '',
      role: (cols[3] || 'student').toLowerCase(),
      rollNo: cols[4] || '',
      batch: cols[5] || '',
      password: cols[6] || '',
    };
  });
}

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export function AdminCredentialsView({
  token,
  categories,
  onUsersUpdated,
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Single credential form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [role, setRole] = useState('student');
  const [batch, setBatch] = useState('2026-2028');
  const [password, setPassword] = useState('');
  const [creatingSingle, setCreatingSingle] = useState(false);

  // Bulk upload state
  const [bulkRows, setBulkRows] = useState([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const [uploadingBulk, setUploadingBulk] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/admin/users', { token });
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load registered users.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateSingle = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setCreatingSingle(true);
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        token,
        body: {
          fullName: fullName.trim(),
          username: username.trim(),
          email: username.trim(),
          rollNo: rollNo.trim(),
          role,
          batch: role === 'student' ? batch : '',
          password,
        },
      });
      setSuccessMsg(`Credential uploaded for ${fullName.trim()} (${username.trim()}).`);
      setFullName('');
      setUsername('');
      setRollNo('');
      setPassword('');
      await loadUsers();
      onUsersUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload user credential.');
    } finally {
      setCreatingSingle(false);
    }
  };

  const handleFileChange = async (e) => {
    setError('');
    setBulkResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkFileName(file.name);
    const content = await file.text();

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const parsed = JSON.parse(content);
        const list = Array.isArray(parsed) ? parsed : [];
        setBulkRows(
          list.map((r) => ({
            username: String(r.username || ''),
            fullName: String(r.fullName || ''),
            email: String(r.email || r.username || ''),
            role: String(r.role || 'student').toLowerCase(),
            rollNo: String(r.rollNo || ''),
            batch: String(r.batch || ''),
            password: String(r.password || ''),
          }))
        );
      } catch {
        setError('Invalid JSON file format.');
      }
    } else {
      setBulkRows(parseCsvCredentials(content));
    }
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'username,fullName,email,role,rollNo,batch,password',
      'abirami@mca.edu,Abirami D,abirami@mca.edu,student,26MX301,2026-2028,Pass2026#1',
      'kalarani@mca.edu,Kalarani R,kalarani@mca.edu,student,26MX322,2026-2028,Pass2026#2',
      'dr.umarani@mca.edu,Dr. Umarani,dr.umarani@mca.edu,faculty,,2026-2028,Fac2026#1',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stdrepo_user_credentials_template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleUploadBulk = async () => {
    if (bulkRows.length === 0) return;
    setError('');
    setUploadingBulk(true);
    try {
      const res = await apiRequest('/api/admin/users/bulk', {
        method: 'POST',
        token,
        body: { records: bulkRows },
      });
      setBulkResult(res);
      if (res.createdCount > 0) {
        setBulkRows([]);
        setBulkFileName('');
        await loadUsers();
        onUsersUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk upload failed.');
    } finally {
      setUploadingBulk(false);
    }
  };

  const handleToggleActive = async (targetUser) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(targetUser.id)}`, {
        method: 'PATCH',
        token,
        body: { isActive: !targetUser.isActive },
      });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Single Credential Upload */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Upload New User Credential
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Admin-only access. Passwords are hashed securely on the server before saving to
            MongoDB.
          </p>

          <form onSubmit={handleCreateSingle} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Abirami D"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Username / Academic Email *
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., abirami@mca.edu"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Roll No (Optional)
                </label>
                <input
                  type="text"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="e.g., 26MX301"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Batch</label>
                <select
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  disabled={role !== 'student'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB] disabled:bg-slate-50"
                >
                  {(categories?.batch || []).map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Initial Password (min 6 chars) *
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generateTempPassword())}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  Generate
                </button>
              </div>
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate password"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono outline-none focus:border-[#2563EB]"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {successMsg && (
              <p className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={creatingSingle}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {creatingSingle ? 'Uploading Credential...' : 'Save User Credential'}
            </button>
          </form>
        </motion.div>

        {/* Right: Bulk CSV / JSON Credential Upload */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05 }}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Bulk Upload Credentials (CSV / JSON)
              </h2>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Download CSV Template
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Columns: <span className="font-mono">username, fullName, email, role, rollNo, batch, password</span>
          </p>

          <label className="mt-5 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-50 p-6 text-center cursor-pointer transition-colors">
            <Upload className="w-6 h-6 text-[#2563EB]" />
            <span className="text-xs font-semibold text-slate-800">
              {bulkFileName || 'Click to select .csv or .json credential file'}
            </span>
            <span className="text-[11px] text-slate-500">
              Up to 200 user credentials per batch upload
            </span>
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {bulkRows.length > 0 && (
            <div className="mt-4 space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Parsed {bulkRows.length} credential record(s) ready for import:
              </div>
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {bulkRows.map((row, idx) => (
                  <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900 truncate">
                      {row.fullName} ({row.username})
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 uppercase shrink-0">
                      {row.role}
                    </span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={uploadingBulk}
                onClick={handleUploadBulk}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {uploadingBulk
                  ? 'Uploading Batch...'
                  : `Upload ${bulkRows.length} Credential(s) to System`}
              </button>
            </div>
          )}

          {bulkResult && (
            <div className="mt-4 border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-xs space-y-1.5">
              <div className="font-bold text-slate-900">
                Import Summary: {bulkResult.createdCount} Created · {bulkResult.skippedCount} Skipped
              </div>
              {bulkResult.skipped.map((s, i) => (
                <div key={i} className="flex items-center gap-1.5 text-amber-700">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {s.username}: {s.reason}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Registered User Directory */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.08 }}
        className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              System User Directory
            </h3>
            <p className="text-xs text-slate-500">
              All registered Student, Faculty, and Admin accounts stored in MongoDB.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {users.length} total accounts
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-4">Username / Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Roll No / Batch</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading user directory...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">{u.fullName}</td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700">
                      {u.username}
                    </td>
                    <td className="py-3.5 px-4 uppercase font-semibold text-slate-700">
                      {u.role}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 tabular-nums">
                      {[u.rollNo, u.batch].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          u.isActive
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            : 'text-slate-600 bg-slate-100 border-slate-200'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        {u.isActive ? 'Disable' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </section>
  );
}
