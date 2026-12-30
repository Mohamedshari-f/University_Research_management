const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    comment: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const researchProposalSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Research title is required'],
      trim: true,
      maxlength: 300,
    },
    abstract: {
      type: String,
      required: [true, 'Abstract is required'],
      trim: true,
    },
    background: {
      type: String,
      required: [true, 'Background of the study is required'],
      trim: true,
    },
    problemStatement: {
      type: String,
      required: [true, 'Problem statement is required'],
      trim: true,
    },
    objectives: {
      type: [String],
      validate: [(v) => v && v.length > 0, 'At least one research objective is required'],
    },
    researchQuestions: {
      type: [String],
      default: [],
    },
    significance: {
      type: String,
      required: [true, 'Significance of the study is required'],
      trim: true,
    },
    scope: {
      type: String,
      required: [true, 'Scope of the study is required'],
      trim: true,
    },
    methodology: {
      type: String,
      required: [true, 'Research methodology is required'],
      trim: true,
    },
    references: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['Draft', 'Submitted', 'Under Review', 'Revision Required', 'Approved', 'Rejected'],
      default: 'Draft',
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    assignedReviewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    documents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document',
      },
    ],
    submittedAt: {
      type: Date,
    },
    approvedAt: {
      type: Date,
    },
    history: [historySchema],
  },
  { timestamps: true }
);

researchProposalSchema.index({ title: 'text', abstract: 'text' });

module.exports = mongoose.model('ResearchProposal', researchProposalSchema);
