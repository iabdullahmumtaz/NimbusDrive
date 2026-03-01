const BASE = import.meta.env.VITE_API_URL || '';

function headers(): HeadersInit {
  const token = localStorage.getItem('nimbus_token');
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...headers(), ...options.headers },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data as T;
}

export async function uploadFile(file: File, parentId: string | null) {
  const fd = new FormData();
  fd.append('file', file);
  if (parentId) fd.append('parentId', parentId);
  const res = await fetch(`${BASE}/api/files/upload`, {
    method: 'POST',
    headers: headers(),
    body: fd,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}
