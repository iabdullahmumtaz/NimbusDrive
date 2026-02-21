import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { nanoid } from 'nanoid';
import User from './models/User.js';
import FileItem from './models/FileItem.js';
import ShareLink from './models/ShareLink.js';
import * as storage from './storage.js';
import { authRequired } from './middleware/auth.js';
import type { PopulatedFileRef } from './types/models.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
const app = express();
const PORT = process.env.PORT || 6014;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

await storage.ensureUploadDir();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nimbusdrive');
mongoose.connection.on('connected', () => console.log('MongoDB connected'));

app.get('/api/health', (_, res) => {
  res.json({ ok: true, storage: storage.storageMode() });
});

app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: 'Email already registered' });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, name: name || email.split('@')[0], passwordHash });
  const token = jwt.sign({ sub: user._id }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: user._id, email: user.email, name: user.name } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ sub: user._id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
});

app.get('/api/auth/me', authRequired, async (req, res) => {
  const user = await User.findById(req.userId).select('email name createdAt');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ id: user._id, email: user.email, name: user.name, createdAt: user.createdAt });
});

app.get('/api/stats', authRequired, async (req, res) => {
  const [files, folders, shares, activeShares, sizeAgg] = await Promise.all([
    FileItem.countDocuments({ ownerId: req.userId, isFolder: false }),
    FileItem.countDocuments({ ownerId: req.userId, isFolder: true }),
    ShareLink.countDocuments({ ownerId: req.userId }),
    ShareLink.countDocuments({ ownerId: req.userId, expiresAt: { $gt: new Date() } }),
    FileItem.aggregate([
      { $match: { ownerId: req.userId, isFolder: false } },
      { $group: { _id: null, total: { $sum: '$size' } } },
    ]),
  ]);
  res.json({
    files,
    folders,
    shares,
    activeShares,
    totalBytes: sizeAgg[0]?.total || 0,
    storage: storage.storageMode(),
    recentFiles: await FileItem.find({ ownerId: req.userId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('name isFolder size updatedAt'),
  });
});

app.get('/api/files', authRequired, async (req, res) => {
  const parentId = req.query.parentId || null;
  const query = { ownerId: req.userId, parentId: parentId || null };
  const items = await FileItem.find(query).sort({ isFolder: -1, name: 1 });
  res.json(items);
});

app.post('/api/folders', authRequired, async (req, res) => {
  const { name, parentId } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const folder = await FileItem.create({
    name,
    ownerId: req.userId,
    parentId: parentId || null,
    isFolder: true,
  });
  res.status(201).json(folder);
});

app.post('/api/files/upload', authRequired, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file required' });
  const { parentId } = req.body;
  const { key, mode } = await storage.saveFile(
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype
  );
  const item = await FileItem.create({
    name: req.file.originalname,
    ownerId: req.userId,
    parentId: parentId || null,
    isFolder: false,
    mimeType: req.file.mimetype,
    size: req.file.size,
    storageKey: key,
    storageMode: mode,
  });
  res.status(201).json(item);
});

app.get('/api/files/:id/download', authRequired, async (req, res) => {
  const item = await FileItem.findOne({ _id: req.params.id, ownerId: req.userId });
  if (!item || item.isFolder) return res.status(404).json({ error: 'Not found' });
  if (!item.storageKey) return res.status(404).json({ error: 'Not found' });
  const mode = item.storageMode ?? 'local';
  if (mode === 's3') {
    const url = await storage.getSignedDownloadUrl(item.storageKey);
    if (url) return res.json({ url });
  }
  const data = await storage.getReadStream(item.storageKey, mode);
  res.setHeader('Content-Type', item.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${item.name}"`);
  res.send(data);
});

app.delete('/api/files/:id', authRequired, async (req, res) => {
  const item = await FileItem.findOne({ _id: req.params.id, ownerId: req.userId });
  if (!item) return res.status(404).json({ error: 'Not found' });
  if (item.isFolder) {
    const children = await FileItem.countDocuments({ parentId: item._id });
    if (children > 0) return res.status(400).json({ error: 'Folder not empty' });
  } else if (item.storageKey) {
    await storage.deleteStored(item.storageKey, item.storageMode);
  }
  await FileItem.deleteOne({ _id: item._id });
  await ShareLink.deleteMany({ fileId: item._id });
  res.json({ ok: true });
});

app.post('/api/files/:id/share', authRequired, async (req, res) => {
  const item = await FileItem.findOne({ _id: req.params.id, ownerId: req.userId, isFolder: false });
  if (!item) return res.status(404).json({ error: 'File not found' });
  const hours = Math.min(Math.max(parseInt(req.body.expiresInHours, 10) || 24, 1), 168);
  const token = nanoid(24);
  const link = await ShareLink.create({
    token,
    fileId: item._id,
    ownerId: req.userId,
    expiresAt: new Date(Date.now() + hours * 3600 * 1000),
  });
  res.status(201).json({
    token: link.token,
    expiresAt: link.expiresAt,
    url: `/share/${link.token}`,
  });
});

app.get('/api/share/:token', async (req, res) => {
  const link = await ShareLink.findOne({ token: req.params.token }).populate('fileId');
  if (!link || link.expiresAt < new Date()) {
    return res.status(410).json({ error: 'Link expired or invalid' });
  }
  const file = link.fileId as unknown as PopulatedFileRef | null;
  if (!file?.storageKey) {
    return res.status(410).json({ error: 'Link expired or invalid' });
  }
  link.downloadCount += 1;
  await link.save();
  if (file.storageMode === 's3') {
    const url = await storage.getSignedDownloadUrl(file.storageKey);
    if (url) return res.json({ name: file.name, url, mimeType: file.mimeType });
  }
  const data = await storage.getReadStream(file.storageKey, file.storageMode);
  res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${file.name}"`);
  res.send(data);
});

app.get('/api/shares', authRequired, async (req, res) => {
  const links = await ShareLink.find({ ownerId: req.userId })
    .populate('fileId', 'name')
    .sort({ createdAt: -1 });
  res.json(
    links.map((l) => ({
      token: l.token,
      fileName: (l.fileId as unknown as PopulatedFileRef | null)?.name,
      expiresAt: l.expiresAt,
      downloadCount: l.downloadCount,
      expired: l.expiresAt < new Date(),
    }))
  );
});

app.delete('/api/shares/:token', authRequired, async (req, res) => {
  const link = await ShareLink.findOne({ token: req.params.token, ownerId: req.userId });
  if (!link) return res.status(404).json({ error: 'Share not found' });
  await ShareLink.deleteOne({ _id: link._id });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`NimbusDrive API on http://localhost:${PORT} [storage: ${storage.storageMode()}]`);
});
