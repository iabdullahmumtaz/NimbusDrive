import { formatDate } from '../utils';
import { api } from '../api';

import type { ShareLink } from '../types';

interface SharesPageProps {
  shares: ShareLink[];
  onRefresh?: () => void;
}

export default function SharesPage({ shares, onRefresh }: SharesPageProps) {
  const copyLink = (token: string) => {
    const full = `${window.location.origin}/share/${token}`;
    navigator.clipboard?.writeText(full);
    alert('Link copied to clipboard');
  };

  const revoke = async (token: string) => {
    if (!confirm('Revoke this share link?')) return;
    await api(`/api/shares/${token}`, { method: 'DELETE' });
    onRefresh?.();
  };

  return (
    <main className="flex-1 p-6 overflow-auto">
      <header className="mb-6">
        <h2 className="text-2xl font-bold text-white">Share Links</h2>
        <p className="text-slate-400 text-sm mt-1">Manage expiring public download links for your files</p>
      </header>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-800/50 text-left text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Downloads</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shares.map((s) => (
              <tr key={s.token} className={`border-t border-slate-800 hover:bg-slate-800/30 ${s.expired ? 'opacity-60' : ''}`}>
                <td className="px-4 py-3 text-slate-200 font-medium">{s.fileName || 'Unknown file'}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(s.expiresAt)}</td>
                <td className="px-4 py-3 text-slate-500">{s.downloadCount}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${s.expired ? 'bg-slate-700 text-slate-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                    {s.expired ? 'Expired' : 'Active'}
                  </span>
                </td>
                <td className="px-4 py-3 space-x-2">
                  {!s.expired && (
                    <button type="button" className="text-sky-400 text-xs hover:text-sky-300" onClick={() => copyLink(s.token)}>Copy link</button>
                  )}
                  <button type="button" className="text-red-400 text-xs hover:text-red-300" onClick={() => revoke(s.token)}>Revoke</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shares.length && (
          <p className="p-8 text-center text-slate-500">No share links yet — create one from the Files page.</p>
        )}
      </div>
    </main>
  );
}
