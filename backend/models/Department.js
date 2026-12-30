const mongoose = require('mongoose');

const programSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    degreeLevel: {
      type: String,
      enum: ['Bachelor', 'Master', 'PhD', 'Diploma'],
      default: 'Master',
    },
    durationYears: { type: Number, default: 2, min: 1, max: 8 },
  },
  { _id: true }
);

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    faculty: {
      type: String,
      required: [true, 'Faculty name is required'],
      trim: true,
      index: true,
    },
    headOfDepartment: {
      type: String,
      trim: true,
      default: '',
    },
    programs: [programSchema],
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

departmentSchema.index({ name: 'text', code: 'text', faculty: 'text' });

module.exports = mongoose.model('Department', departmentSchema);
