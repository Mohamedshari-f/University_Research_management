const mongoose = require('mongoose');

const examinerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    examinerId: {
      type: String,
      required: [true, 'Examiner ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      index: true,
    },
    institution: {
      type: String,
      trim: true,
      default: 'Internal University Faculty',
    },
    isExternal: {
      type: Boolean,
      default: false,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    qualifications: {
      type: String,
      trim: true,
      default: 'PhD',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Examiner', examinerSchema);
