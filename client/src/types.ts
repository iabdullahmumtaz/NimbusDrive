export interface User {
  id?: string;
  _id?: string;
  email: string;
  name?: string;
  createdAt?: string;
}

export interface FileItem {
  _id: string;
  name: string;
  isFolder: boolean;
  size?: number;
  mimeType?: string;
  updatedAt?: string;
}

export interface ShareLink {
  token: string;
  fileName?: string;
  expiresAt: string;
  downloadCount: number;
  expired: boolean;
}

export interface Stats {
  files: number;
  folders: number;
  shares: number;
  activeShares: number;
  totalBytes: number;
  storage: 's3' | 'local';
  recentFiles: FileItem[];
}

export interface Breadcrumb {
  id: string | null;
  name: string;
}
