import { useEffect, useState } from 'react';
import { api } from '../api';
import { formatDate } from '../utils';

import type { Stats, User } from '../types';

interface SettingsPageProps {
  user: User;
  stats: Stats | null;
}

export default function SettingsPage({ user, stats }: SettingsPageProps) {
  const [health, setHealth] = useState<{ ok: boolean } | null>(null);

  useEffect(() => {
    api<{ ok: boolean }>('/api/health').then(setHealth).catch(() => setHealth({ ok: false }));
  }, []);

  const rows = [
    { label: 'Account email', value: user?.email },
    { label: 'Display name', value: user?.name || '—' },
    { label: 'Member since', value: user?.createdAt ? formatDate(user.createdAt) : '—' },
    { label: 'Storage backend', value: stats?.storage === 's3' ? 'AWS S3' : 'Local filesystem' },
    { label: 'API status', value: health?.ok ? 'Online' : 'Unreachable' },
    { label: 'Total files', value: stats?.files ?? 0 },
    { label: 'Total folders', value: stats?.folders ?? 0 },
    { label: 'Share links', value: stats?.shares ?? 0 },
  ];

  return (
    <main className="flex-1 p-6 overflow-auto">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="text-slate-400 text-sm mt-1">Account and storage configuration</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card">
          <h3 className="font-semibold text-white mb-4">Account</h3>
          <dl className="space-y-3">
            {rows.slice(0, 3).map((r) => (
              <p key={r.label} className="flex justify-between gap-4 text-sm border-b border-slate-800 pb-3 last:border-0">
                <dt className="text-slate-500">{r.label}</dt>
                <dd className="text-slate-200 text-right">{r.value}</dd>
              </p>
            ))}
          </dl>
        </section>

        <section className="card">
          <h3 className="font-semibold text-white mb-4">Storage & API</h3>
          <dl className="space-y-3">
            {rows.slice(3).map((r) => (
              <p key={r.label} className="flex justify-between gap-4 text-sm border-b border-slate-800 pb-3 last:border-0">
                <dt className="text-slate-500">{r.label}</dt>
                <dd className={`text-right ${r.label === 'API status' && health?.ok ? 'text-emerald-400' : 'text-slate-200'}`}>{r.value}</dd>
              </p>
            ))}
          </dl>
        </section>
      </div>

      <section className="card mt-6">
        <h3 className="font-semibold text-white mb-3">AWS S3 integration</h3>
        <p className="text-slate-400 text-sm leading-relaxed">
          When <code className="text-sky-400 bg-slate-800 px-1 rounded">AWS_ACCESS_KEY_ID</code>,{' '}
          <code className="text-sky-400 bg-slate-800 px-1 rounded">AWS_SECRET_ACCESS_KEY</code>, and{' '}
          <code className="text-sky-400 bg-slate-800 px-1 rounded">AWS_S3_BUCKET</code> are set in the server environment,
          uploads are stored in S3 with signed download URLs. Otherwise files are saved to{' '}
          <code className="text-sky-400 bg-slate-800 px-1 rounded">server/uploads/</code> on disk.
        </p>
        <p className="text-slate-500 text-xs mt-4">
          Current mode: <span className="text-sky-400 capitalize">{stats?.storage || 'local'}</span>
        </p>
      </section>
    </main>
  );
}
