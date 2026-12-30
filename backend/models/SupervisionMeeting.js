const mongoose = require('mongoose');

const supervisionMeetingSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResearchProject',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    supervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supervisor',
      required: true,
      index: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 10,
      max: 240,
    },
    mode: {
      type: String,
      enum: ['In-Person', 'Online'],
      default: 'In-Person',
    },
    locationOrLink: {
      type: String,
      trim: true,
      default: '',
    },
    agenda: {
      type: String,
      required: [true, 'Meeting agenda is required'],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    actionItems: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupervisionMeeting', supervisionMeetingSchema);
