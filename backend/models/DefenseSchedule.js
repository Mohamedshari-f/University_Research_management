const mongoose = require('mongoose');

const panelMemberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    panelRole: {
      type: String,
      enum: ['Chair', 'Internal Examiner', 'External Examiner', 'Supervisor'],
      default: 'Internal Examiner',
    },
  },
  { _id: false }
);

const defenseScheduleSchema = new mongoose.Schema(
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
    thesis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ThesisSubmission',
    },
    defenseDate: {
      type: Date,
      required: [true, 'Defense date is required'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      trim: true,
      default: '',
    },
    venue: {
      type: String,
      required: [true, 'Defense venue is required'],
      trim: true,
    },
    mode: {
      type: String,
      enum: ['In-Person', 'Hybrid', 'Online'],
      default: 'In-Person',
    },
    panelMembers: [panelMemberSchema],
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Postponed', 'Cancelled'],
      default: 'Scheduled',
      index: true,
    },
    outcome: {
      type: String,
      enum: ['Pending', 'Passed', 'Passed with Corrections', 'Deferred', 'Failed'],
      default: 'Pending',
    },
    finalGrade: {
      type: String,
      trim: true,
      default: '',
    },
    recommendations: {
      type: String,
      trim: true,
      default: '',
    },
    minutes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DefenseSchedule', defenseScheduleSchema);
