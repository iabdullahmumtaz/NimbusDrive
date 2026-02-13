import mongoose from 'mongoose';

const shareLinkSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true },
    fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'FileItem', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('ShareLink', shareLinkSchema);
