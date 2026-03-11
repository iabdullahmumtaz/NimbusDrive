import { useState, type FormEvent } from 'react';
import { api } from '../api';
import type { User } from '../types';

interface AuthPageProps {
  onAuth: (user: User) => void;
}

export default function AuthPage({ onAuth }: AuthPageProps) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api<{ token: string; user: User }>(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem('nimbus_token', data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
      </div>
      <form onSubmit={submit} className="relative w-full max-w-md bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-sky-500/20">
            N
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">NimbusDrive</h1>
            <p className="text-slate-500 text-sm">Cloud file storage</p>
          </div>
        </div>

        {error && (
          <p className="text-red-400 text-sm mb-4 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
        )}

        <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Email</label>
        <input
          className="input-field mb-4"
          placeholder="you@example.com"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Password</label>
        <input
          className="input-field mb-6"
          placeholder="••••••••"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
          {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>

        <button
          type="button"
          className="w-full mt-4 text-sm text-slate-400 hover:text-sky-400 transition"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
        >
          {mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign in'}
        </button>

        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-3 gap-3 text-center">
          {[
            { icon: '📁', label: 'Folders' },
            { icon: '🔗', label: 'Share links' },
            { icon: '☁️', label: 'S3 storage' },
          ].map((f) => (
            <div key={f.label} className="text-xs text-slate-500">
              <span className="text-lg block mb-1">{f.icon}</span>
              {f.label}
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}
