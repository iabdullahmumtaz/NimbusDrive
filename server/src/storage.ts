import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import type { StorageMode } from './types/models.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const useS3 = Boolean(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_S3_BUCKET
);

let s3Client: S3Client | undefined;

if (useS3) {
  s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
}

export function storageMode(): StorageMode {
  return useS3 ? 's3' : 'local';
}

export async function ensureUploadDir(): Promise<void> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

export async function saveFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<{ key: string; mode: StorageMode }> {
  const key = `${uuidv4()}-${originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  if (useS3 && s3Client) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return { key, mode: 's3' };
  }

  const filePath = path.join(UPLOAD_DIR, key);
  await fs.writeFile(filePath, buffer);
  return { key, mode: 'local' };
}

export async function getReadStream(key: string, mode: StorageMode): Promise<unknown> {
  if (mode === 's3' && useS3 && s3Client) {
    const res = await s3Client.send(
      new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key })
    );
    return res.Body;
  }
  const filePath = path.join(UPLOAD_DIR, key);
  return fs.readFile(filePath);
}

export async function getSignedDownloadUrl(key: string): Promise<string | null> {
  if (!useS3 || !s3Client) return null;
  return getSignedUrl(
    s3Client,
    new GetObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key }),
    { expiresIn: 3600 }
  );
}

export async function deleteStored(key: string, mode: StorageMode): Promise<void> {
  if (mode === 's3' && useS3 && s3Client) {
    await s3Client.send(
      new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key })
    );
    return;
  }
  try {
    await fs.unlink(path.join(UPLOAD_DIR, key));
  } catch {
    /* ignore */
  }
}
