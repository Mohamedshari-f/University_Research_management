const mongoose = require('mongoose');

const proposalReviewSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResearchProposal',
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    decision: {
      type: String,
      enum: ['Pending', 'Approved', 'Revision Required', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    comments: {
      type: String,
      trim: true,
      default: '',
    },
    strengths: {
      type: String,
      trim: true,
      default: '',
    },
    weaknesses: {
      type: String,
      trim: true,
      default: '',
    },
    recommendations: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

proposalReviewSchema.index({ proposal: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('ProposalReview', proposalReviewSchema);
