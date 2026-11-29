/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { apiRequest } from './api.js';
import { LoginView } from './components/LoginView.jsx';
import { TopNav } from './components/TopNav.jsx';
import { HeroBanner } from './components/HeroBanner.jsx';
import { DiscoverView } from './components/DiscoverView.jsx';
import { UploadProjectView } from './components/UploadProjectView.jsx';
import { AssignedTasksView } from './components/AssignedTasksView.jsx';
import { FacultyQualityGateView } from './components/FacultyQualityGateView.jsx';
import { AdminCredentialsView } from './components/AdminCredentialsView.jsx';
import { AdminTasksCategoriesView } from './components/AdminTasksCategoriesView.jsx';

export default function App() {
  const [checkingInit, setCheckingInit] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [provisionedCreds, setProvisionedCreds] = useState([]);

  // Session held strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('discover');

  const [categories, setCategories] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiRequest('/api/auth/bootstrap-status')
      .then((res) => setInitialized(res.initialized))
      .catch(() => setInitialized(true))
      .finally(() => setCheckingInit(false));
  }, []);

  const loadWorkspaceMetadata = useCallback(async (authToken) => {
    try {
      const [cats, repoStats] = await Promise.all([
        apiRequest('/api/categories', { token: authToken }),
        apiRequest('/api/stats', { token: authToken }),
      ]);
      setCategories(cats);
      setStats(repoStats);
    } catch {
      // handled cleanly by individual views
    }
  }, []);

  const handleLoginSuccess = (authToken, loggedUser) => {
    setToken(authToken);
    setUser(loggedUser);
    setActiveTab('discover');
    loadWorkspaceMetadata(authToken);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setCategories(null);
    setStats(null);
    setActiveTab('discover');
  };

  if (checkingInit) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xs font-display font-semibold tracking-wider text-slate-500 uppercase">
          Loading STDREPO Portal...
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <MotionConfig reducedMotion="user">
        <LoginView
          initialized={initialized}
          onInitialized={(creds) => {
            setInitialized(true);
            setProvisionedCreds(creds);
          }}
          provisionedCreds={provisionedCreds}
          onLoginSuccess={handleLoginSuccess}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white flex flex-col">
        <TopNav
          user={user}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onLogout={handleLogout}
        />

        <HeroBanner stats={stats} />

        <main className="flex-1 bg-white">
          <AnimatePresence mode="wait">
            {activeTab === 'discover' && (
              <motion.div
                key="tab-discover"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <DiscoverView
                  token={token}
                  user={user}
                  categories={categories}
                  onBookmarksUpdated={(bookmarkedProjects) =>
                    setUser((prev) => (prev ? { ...prev, bookmarkedProjects } : prev))
                  }
                />
              </motion.div>
            )}

            {activeTab === 'upload' && user.role === 'student' && (
              <motion.div
                key="tab-upload"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <UploadProjectView
                  token={token}
                  categories={categories}
                  onProjectSubmitted={() => loadWorkspaceMetadata(token)}
                />
              </motion.div>
            )}

            {activeTab === 'tasks' && (user.role === 'student' || user.role === 'faculty') && (
              <motion.div
                key="tab-tasks"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <AssignedTasksView token={token} user={user} />
              </motion.div>
            )}

            {activeTab === 'quality_gate' && user.role === 'faculty' && (
              <motion.div
                key="tab-quality-gate"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <FacultyQualityGateView
                  token={token}
                  user={user}
                  onReviewSaved={() => loadWorkspaceMetadata(token)}
                />
              </motion.div>
            )}

            {activeTab === 'admin_users' && user.role === 'admin' && (
              <motion.div
                key="tab-admin-users"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <AdminCredentialsView
                  token={token}
                  categories={categories}
                  onUsersUpdated={() => loadWorkspaceMetadata(token)}
                />
              </motion.div>
            )}

            {activeTab === 'admin_tasks' && user.role === 'admin' && (
              <motion.div
                key="tab-admin-tasks"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <AdminTasksCategoriesView
                  token={token}
                  categories={categories}
                  onCategoriesUpdated={() => loadWorkspaceMetadata(token)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}
