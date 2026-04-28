export function formatSize(bytes: number | undefined | null) {
  if (!bytes) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(1)} ${u[i]}`;
}

export function formatDate(d: string | Date | undefined | null) {
  if (!d) return '—';
  return new Date(d).toLocaleString();
}
