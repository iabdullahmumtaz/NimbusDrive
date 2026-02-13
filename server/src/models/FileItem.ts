import mongoose from 'mongoose';

const fileItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileItem', default: null },
    isFolder: { type: Boolean, default: false },
    mimeType: String,
    size: { type: Number, default: 0 },
    storageKey: String,
    storageMode: { type: String, enum: ['s3', 'local'], default: 'local' },
  },
  { timestamps: true }
);

fileItemSchema.index({ ownerId: 1, parentId: 1 });

export default mongoose.model('FileItem', fileItemSchema);
