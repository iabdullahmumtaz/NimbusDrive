import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import type { ShareLink, Stats, User } from './types';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import FilesPage from './pages/FilesPage';
import SharesPage from './pages/SharesPage';
import SettingsPage from './pages/SettingsPage';
import SharePublicPage from './pages/SharePublicPage';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '◉' },
  { id: 'files', label: 'My Files', icon: '📁' },
  { id: 'shares', label: 'Share Links', icon: '🔗' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

function getShareToken() {
  const m = window.location.pathname.match(/^\/share\/([A-Za-z0-9_-]+)/);
  return m?.[1] || null;
}

export default function App() {
  const [shareToken] = useState(getShareToken);
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [shares, setShares] = useState<ShareLink[]>([]);
  const [parentId, setParentId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string | null; name: string }[]>([]);

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('nimbus_token')) return;
    try {
      const [statsData, shareList] = await Promise.all([
        api<Stats>('/api/stats'),
        api<ShareLink[]>('/api/shares'),
      ]);
      setStats(statsData);
      setShares(shareList);
    } catch {
      /* handled on auth */
    }
  }, []);

  useEffect(() => {
    if (shareToken) {
      setLoading(false);
      return;
    }
    const token = localStorage.getItem('nimbus_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api<User>('/api/auth/me')
      .then((u) => {
        setUser(u);
        return refresh();
      })
      .catch(() => localStorage.removeItem('nimbus_token'))
      .finally(() => setLoading(false));
  }, [shareToken, refresh]);

  const logout = () => {
    localStorage.removeItem('nimbus_token');
    setUser(null);
    setStats(null);
    setShares([]);
  };

  if (shareToken) return <SharePublicPage token={shareToken} />;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Loading NimbusDrive…
      </div>
    );
  }

  if (!user) return <AuthPage onAuth={(u) => { setUser(u); refresh(); }} />;

  const recentFiles = stats?.recentFiles || [];

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      <aside className="w-56 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-xs font-bold">N</div>
            <div>
              <h1 className="font-bold text-sm text-white">NimbusDrive</h1>
              <p className="text-[10px] text-slate-500">Cloud storage</p>
            </div>
          </div>
        </div>
        <nav className="p-3 space-y-1 flex-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link w-full ${view === item.id ? 'active' : ''}`}
              onClick={() => setView(item.id)}
            >
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800">
          <p className="text-xs text-slate-500 truncate">{user.email}</p>
          <button type="button" className="mt-2 text-xs text-slate-500 hover:text-white" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      {view === 'dashboard' && (
        <Dashboard stats={stats} shares={shares} recentFiles={recentFiles} user={user} onNavigate={setView} />
      )}
      {view === 'files' && (
        <FilesPage
          parentId={parentId}
          setParentId={setParentId}
          breadcrumbs={breadcrumbs}
          setBreadcrumbs={setBreadcrumbs}
          onRefresh={refresh}
        />
      )}
      {view === 'shares' && <SharesPage shares={shares} onRefresh={refresh} />}
      {view === 'settings' && <SettingsPage user={user} stats={stats} />}
    </div>
  );
}
