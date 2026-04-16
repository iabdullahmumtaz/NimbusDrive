export type StorageMode = 's3' | 'local';

export interface PopulatedFileRef {
  name: string;
  storageKey: string;
  storageMode: StorageMode;
  mimeType?: string;
}
