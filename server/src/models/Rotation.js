import mongoose from 'mongoose';

// One document only. "On call now" is computed from these fields, never stored.
const rotationSchema = new mongoose.Schema(
  {
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    shiftHours: { type: Number, required: true, min: 1 },
    startsAt: { type: Date, required: true },
    escalationMinutes: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);

export const Rotation = mongoose.model('Rotation', rotationSchema);
