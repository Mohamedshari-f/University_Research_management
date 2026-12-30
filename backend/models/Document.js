const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileName: {
      type: String,
      required: true,
      unique: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    category: {
      type: String,
      enum: [
        'Proposal',
        'Thesis Chapter',
        'Final Thesis',
        'Progress Report',
        'Review Feedback',
        'Evaluation',
        'Approval Record',
        'Defense Document',
      ],
      required: true,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    relatedModel: {
      type: String,
      enum: ['ResearchProposal', 'ResearchProject', 'ProgressReport', 'ThesisSubmission', 'Evaluation', 'DefenseSchedule', 'General'],
      default: 'General',
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  { timestamps: true }
);

documentSchema.index({ title: 'text', originalName: 'text' });

module.exports = mongoose.model('Document', documentSchema);
