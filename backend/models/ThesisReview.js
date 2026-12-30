const mongoose = require('mongoose');

const thesisReviewSchema = new mongoose.Schema(
  {
    thesis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ThesisSubmission',
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewerRole: {
      type: String,
      enum: ['supervisor', 'examiner', 'coordinator'],
      required: true,
    },
    decision: {
      type: String,
      enum: ['Pending', 'Approved', 'Corrections Required', 'Rejected'],
      default: 'Pending',
    },
    comments: {
      type: String,
      trim: true,
      default: '',
    },
    correctionsList: {
      type: [String],
      default: [],
    },
    reviewedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ThesisReview', thesisReviewSchema);
