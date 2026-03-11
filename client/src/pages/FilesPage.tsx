import { useEffect, useState, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import { api, uploadFile } from '../api';
import { formatSize } from '../utils';
import type { FileItem } from '../types';

interface FilesPageProps {
  parentId: string | null;
  setParentId: (id: string | null) => void;
  breadcrumbs: { id: string | null; name: string }[];
  setBreadcrumbs: Dispatch<SetStateAction<{ id: string | null; name: string }[]>>;
  onRefresh?: () => void;
}

export default function FilesPage({ parentId, setParentId, breadcrumbs, setBreadcrumbs, onRefresh }: FilesPageProps) {
  const [items, setItems] = useState<FileItem[]>([]);
  const [newFolder, setNewFolder] = useState('');
  const [error, setError] = useState('');
  const [shareModal, setShareModal] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const q = parentId ? `?parentId=${parentId}` : '';
      const files = await api<FileItem[]>(`/api/files${q}`);
      setItems(files);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [parentId]);

  const openFolder = (folder: FileItem) => {
    setBreadcrumbs((b) => [...b, { id: parentId, name: folder.name }]);
    setParentId(folder._id);
  };

  const goUp = () => {
    const prev = breadcrumbs[breadcrumbs.length - 1];
    setBreadcrumbs((b) => b.slice(0, -1));
    setParentId(prev?.id ?? null);
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadFile(file, parentId);
      await load();
      onRefresh?.();
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const createFolder = async () => {
    if (!newFolder.trim()) return;
    await api('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newFolder, parentId }),
    });
    setNewFolder('');
    await load();
    onRefresh?.();
  };

  const createShare = async (fileId: string, hours: number) => {
    const link = await api<{ token: string; expiresAt: string }>(`/api/files/${fileId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresInHours: hours }),
    });
    const full = `${window.location.origin}/share/${link.token}`;
    navigator.clipboard?.writeText(full);
    setShareModal(null);
    onRefresh?.();
    alert(`Share link copied (expires ${new Date(link.expiresAt).toLocaleString()}):\n${full}`);
  };

  const downloadFile = async (item: FileItem) => {
    const token = localStorage.getItem('nimbus_token');
    const res = await fetch(`/api/files/${item._id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const { url } = await res.json();
      window.open(url, '_blank');
    } else if (res.ok) {
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = item.name;
      a.click();
      URL.revokeObjectURL(a.href);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm('Delete this item?')) return;
    await api(`/api/files/${id}`, { method: 'DELETE' });
    await load();
    onRefresh?.();
  };

  return (
    <main className="flex-1 p-6 overflow-auto">
      <header className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {breadcrumbs.length > 0 && (
              <button type="button" onClick={goUp} className="text-sky-400 hover:text-sky-300 text-sm">
                ← Back
              </button>
            )}
            <h2 className="text-2xl font-bold text-white">My Files</h2>
          </div>
          {breadcrumbs.length > 0 && (
            <p className="text-slate-500 text-sm">
              {breadcrumbs.map((b) => b.name).join(' / ')}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <input type="file" id="file-upload" className="hidden" onChange={handleUpload} />
          <label htmlFor="file-upload" className="btn-primary cursor-pointer">
            Upload file
          </label>
        </div>
      </header>

      {error && <p className="text-red-400 mb-4 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

      <div className="flex gap-2 mb-6">
        <input
          className="input-field flex-1 max-w-xs"
          placeholder="New folder name"
          value={newFolder}
          onChange={(e) => setNewFolder(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && createFolder()}
        />
        <button type="button" onClick={createFolder} className="btn-secondary">
          Create folder
        </button>
      </div>

      <div className="card overflow-hidden p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-800/50 text-left text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-500">Loading…</td>
              </tr>
            ) : items.map((item) => (
              <tr key={item._id} className="border-t border-slate-800 hover:bg-slate-800/30">
                <td className="px-4 py-3">
                  {item.isFolder ? (
                    <button type="button" className="text-sky-400 font-medium flex items-center gap-2 hover:text-sky-300" onClick={() => openFolder(item)}>
                      <span>📁</span> {item.name}
                    </button>
                  ) : (
                    <span className="flex items-center gap-2 text-slate-200">📄 {item.name}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500">{item.isFolder ? '—' : formatSize(item.size)}</td>
                <td className="px-4 py-3 space-x-2">
                  {!item.isFolder && (
                    <>
                      <button type="button" className="text-sky-400 text-xs hover:text-sky-300" onClick={() => downloadFile(item)}>Download</button>
                      <button type="button" className="text-sky-400 text-xs hover:text-sky-300" onClick={() => setShareModal(item._id)}>Share</button>
                    </>
                  )}
                  <button type="button" className="text-red-400 text-xs hover:text-red-300" onClick={() => deleteItem(item._id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !items.length && (
          <p className="p-8 text-center text-slate-500">Empty folder — upload a file or create a folder</p>
        )}
      </div>

      {shareModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-semibold text-white mb-2">Create share link</h3>
            <p className="text-sm text-slate-400 mb-4">Link expires after selected duration</p>
            <div className="flex flex-col gap-2">
              {[1, 24, 72, 168].map((h) => (
                <button key={h} type="button" className="border border-slate-700 rounded-lg py-2 text-slate-200 hover:bg-slate-800 hover:border-sky-500/40 transition" onClick={() => createShare(shareModal, h)}>
                  {h < 24 ? `${h} hour(s)` : `${h / 24} day(s)`}
                </button>
              ))}
            </div>
            <button type="button" className="mt-4 text-sm text-slate-500 hover:text-slate-300" onClick={() => setShareModal(null)}>Cancel</button>
          </div>
        </div>
      )}
    </main>
  );
}
