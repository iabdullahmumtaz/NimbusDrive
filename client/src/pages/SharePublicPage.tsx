import { useEffect, useState } from 'react';

interface SharePublicPageProps {
  token: string;
}

export default function SharePublicPage({ token }: SharePublicPageProps) {
  const [status, setStatus] = useState('loading');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      return;
    }
    fetch(`/api/share/${token}`)
      .then(async (res) => {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (!res.ok) {
            setStatus('invalid');
            return;
          }
          setFileName(data.name || 'download');
          if (data.url) {
            window.location.href = data.url;
            setStatus('redirect');
            return;
          }
        }
        if (res.ok) {
          const cd = res.headers.get('content-disposition') || '';
          const match = cd.match(/filename="([^"]+)"/);
          const name = match?.[1] || 'download';
          setFileName(name);
          const blob = await res.blob();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = name;
          a.click();
          URL.revokeObjectURL(a.href);
          setStatus('done');
          return;
        }
        setStatus('invalid');
      })
      .catch(() => setStatus('invalid'));
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="card max-w-md w-full text-center">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg mx-auto mb-4">N</div>
        <h1 className="text-xl font-bold text-white mb-2">NimbusDrive Share</h1>
        {status === 'loading' && <p className="text-slate-400 text-sm">Preparing download…</p>}
        {status === 'redirect' && <p className="text-slate-400 text-sm">Redirecting to download…</p>}
        {status === 'done' && <p className="text-emerald-400 text-sm">Download started{fileName ? `: ${fileName}` : ''}</p>}
        {status === 'invalid' && <p className="text-red-400 text-sm">This share link is expired or invalid.</p>}
      </div>
    </div>
  );
}
