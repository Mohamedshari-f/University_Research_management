const mongoose = require('mongoose');

const evaluationSchema = new mongoose.Schema(
  {
    thesis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ThesisSubmission',
      required: true,
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResearchProject',
      required: true,
      index: true,
    },
    examiner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    criteriaScores: {
      originality: { type: Number, min: 0, max: 20, default: 0 },
      methodology: { type: Number, min: 0, max: 25, default: 0 },
      literatureReview: { type: Number, min: 0, max: 15, default: 0 },
      analysis: { type: Number, min: 0, max: 25, default: 0 },
      presentation: { type: Number, min: 0, max: 15, default: 0 },
    },
    totalMarks: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    maxMarks: {
      type: Number,
      default: 100,
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'F'],
      required: true,
    },
    decision: {
      type: String,
      enum: ['Pass', 'Pass with Minor Corrections', 'Pass with Major Corrections', 'Fail'],
      required: true,
    },
    feedback: {
      type: String,
      required: [true, 'Examiner feedback is required'],
      trim: true,
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

evaluationSchema.index({ thesis: 1, examiner: 1 }, { unique: true });

module.exports = mongoose.model('Evaluation', evaluationSchema);
