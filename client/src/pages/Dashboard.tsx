import { formatDate, formatSize } from '../utils';
import type { FileItem, ShareLink, Stats, User } from '../types';

interface DashboardProps {
  stats: Stats | null;
  shares: ShareLink[];
  recentFiles: FileItem[];
  user: User;
  onNavigate: (view: string) => void;
}

export default function Dashboard({ stats, shares, recentFiles, user, onNavigate }: DashboardProps) {
  const cards = [
    { label: 'Files', value: stats?.files ?? 0, color: 'from-sky-400 to-blue-600', action: 'files' },
    { label: 'Folders', value: stats?.folders ?? 0, color: 'from-indigo-400 to-violet-600', action: 'files' },
    { label: 'Active shares', value: stats?.activeShares ?? 0, color: 'from-emerald-400 to-teal-600', action: 'shares' },
    { label: 'Storage used', value: formatSize(stats?.totalBytes), color: 'from-amber-400 to-orange-600', action: 'files' },
  ];

  const features = [
    { title: 'Folder hierarchy', desc: 'Organize uploads in nested folders with breadcrumb navigation', icon: '📁', action: 'files' },
    { title: 'Expiring share links', desc: 'Generate public links that expire from 1 hour to 7 days', icon: '🔗', action: 'shares' },
    { title: 'AWS S3 storage', desc: stats?.storage === 's3' ? 'Connected — files stored in S3 bucket' : 'Using local storage — add AWS credentials to enable S3', icon: '☁️', action: 'settings' },
    { title: 'Secure downloads', desc: 'JWT-protected file access with signed S3 URLs when configured', icon: '🔒', action: 'settings' },
  ];

  const activeShares = shares.filter((s) => !s.expired).slice(0, 5);

  return (
    <main className="flex-1 p-6 overflow-auto">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-white">Dashboard</h2>
        <p className="text-slate-400 text-sm mt-1">
          Welcome back{user?.name ? `, ${user.name}` : ''}
          {stats?.storage && (
            <span className="ml-2 text-sky-400 capitalize">({stats.storage} storage)</span>
          )}
        </p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => s.action && onNavigate(s.action)}
            className="card hover:border-sky-500/40 text-left transition group"
          >
            <p className="text-slate-400 text-xs uppercase tracking-wide">{s.label}</p>
            <p className={`text-3xl font-bold mt-2 bg-gradient-to-r ${s.color} bg-clip-text text-transparent`}>{s.value}</p>
          </button>
        ))}
      </div>

      <section className="mb-8">
        <h3 className="section-title">Platform features</h3>
        <div className="grid md:grid-cols-2 gap-4">
          {features.map((f) => (
            <button
              key={f.title}
              type="button"
              onClick={() => f.action && onNavigate(f.action)}
              className="card hover:border-sky-500/40 text-left transition"
            >
              <span className="text-2xl">{f.icon}</span>
              <h4 className="font-semibold text-white mt-3">{f.title}</h4>
              <p className="text-slate-400 text-sm mt-1">{f.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-white">Recent files</h3>
            <button type="button" className="text-xs text-sky-400 hover:text-sky-300" onClick={() => onNavigate('files')}>
              Open files
            </button>
          </div>
          {recentFiles.slice(0, 5).map((f) => (
            <div key={f._id} className="flex justify-between items-center py-2 border-b border-slate-800 last:border-0">
              <div className="flex items-center gap-2 min-w-0">
                <span>{f.isFolder ? '📁' : '📄'}</span>
                <p className="text-sm text-white font-medium truncate">{f.name}</p>
              </div>
              <span className="text-xs text-slate-500 shrink-0 ml-2">{f.isFolder ? 'Folder' : formatSize(f.size)}</span>
            </div>
          ))}
          {!recentFiles.length && <p className="text-slate-500 text-sm">No files yet — upload your first file.</p>}
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-white">Active share links</h3>
            <button type="button" className="text-xs text-sky-400 hover:text-sky-300" onClick={() => onNavigate('shares')}>
              Manage shares
            </button>
          </div>
          {activeShares.map((s) => (
            <div key={s.token} className="flex justify-between items-center py-2 border-b border-slate-800 last:border-0">
              <div className="min-w-0">
                <p className="text-sm text-white font-medium truncate">{s.fileName}</p>
                <p className="text-xs text-slate-500">Expires {formatDate(s.expiresAt)}</p>
              </div>
              <span className="text-xs text-emerald-400 shrink-0 ml-2">{s.downloadCount} dl</span>
            </div>
          ))}
          {!activeShares.length && <p className="text-slate-500 text-sm">No active shares — create one from a file.</p>}
        </div>
      </section>
    </main>
  );
}
