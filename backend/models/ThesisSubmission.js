const mongoose = require('mongoose');

const thesisSubmissionSchema = new mongoose.Schema(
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
    submissionType: {
      type: String,
      enum: ['Chapter', 'Final Thesis', 'Revised Final'],
      required: true,
      index: true,
    },
    chapterNumber: {
      type: Number,
      min: 1,
      max: 12,
    },
    title: {
      type: String,
      required: [true, 'Submission title is required'],
      trim: true,
    },
    abstract: {
      type: String,
      trim: true,
      default: '',
    },
    version: {
      type: Number,
      default: 1,
    },
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
    },
    assignedExaminers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: [
        'Submitted',
        'Under Review',
        'Corrections Required',
        'Supervisor Approved',
        'Examiner Approved',
        'Final Approved',
      ],
      default: 'Submitted',
      index: true,
    },
    supervisorComments: {
      type: String,
      trim: true,
      default: '',
    },
    correctionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

thesisSubmissionSchema.index({ title: 'text' });

module.exports = mongoose.model('ThesisSubmission', thesisSubmissionSchema);
