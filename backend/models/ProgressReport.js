const mongoose = require('mongoose');

const progressReportSchema = new mongoose.Schema(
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
    reportType: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Milestone'],
      default: 'Monthly',
    },
    periodLabel: {
      type: String,
      required: [true, 'Reporting period is required'],
      trim: true,
    },
    summary: {
      type: String,
      required: [true, 'Progress summary is required'],
      trim: true,
    },
    accomplishments: {
      type: String,
      trim: true,
      default: '',
    },
    challenges: {
      type: String,
      trim: true,
      default: '',
    },
    nextSteps: {
      type: String,
      trim: true,
      default: '',
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    supervisorFeedback: {
      type: String,
      trim: true,
      default: '',
    },
    recommendations: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Submitted', 'Reviewed', 'Needs Attention'],
      default: 'Submitted',
      index: true,
    },
    reviewedAt: {
      type: Date,
    },
    documents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProgressReport', progressReportSchema);
