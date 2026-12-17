import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// Embedded: the timeline is always read with its incident and never queried alone.
const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['created', 'assigned', 'acknowledged', 'escalated', 'resolved', 'note_added'],
    },
    at: { type: Date, required: true },
    actor: { type: ObjectId, ref: 'User', default: null }, // null = system
    to: { type: ObjectId, ref: 'User' },
    text: { type: String },
  },
  { _id: false },
);

const incidentSchema = new mongoose.Schema(
  {
    service: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    severity: { type: String, required: true, enum: ['critical', 'high', 'medium', 'low'] },
    source: { type: String, default: 'api' },
    status: {
      type: String,
      required: true,
      enum: ['triggered', 'acknowledged', 'resolved'],
      default: 'triggered',
    },
    dedupKey: { type: String, required: true },
    isOpen: { type: Boolean, required: true, default: true },
    alertCount: { type: Number, required: true, default: 1 },
    lastSeenAt: { type: Date, required: true },
    assignee: { type: ObjectId, ref: 'User', default: null },
    assignedAt: { type: Date, default: null },
    escalationLevel: { type: Number, default: 0 },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    timeline: [timelineEntrySchema],
  },
  { timestamps: true },
);

// Two alerts arriving at once can't both create an open incident for the same key.
incidentSchema.index({ dedupKey: 1 }, { unique: true, partialFilterExpression: { isOpen: true } });
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 }); // list filters
incidentSchema.index({ status: 1, assignedAt: 1 }); // escalation scan

export const Incident = mongoose.model('Incident', incidentSchema);
