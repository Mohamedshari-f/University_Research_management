const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
      index: true,
    },
    faculty: {
      type: String,
      trim: true,
      default: '',
    },
    program: {
      type: String,
      required: [true, 'Academic program is required'],
      trim: true,
    },
    academicLevel: {
      type: String,
      enum: ['Undergraduate', 'Master', 'PhD', 'Diploma'],
      default: 'Master',
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
      index: true,
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    academicStatus: {
      type: String,
      enum: ['Active', 'On Leave', 'Graduated', 'Suspended'],
      default: 'Active',
    },
    researchStatus: {
      type: String,
      enum: [
        'Not Started',
        'Proposal Stage',
        'In Progress',
        'Thesis Submitted',
        'Defense Scheduled',
        'Completed',
      ],
      default: 'Not Started',
      index: true,
    },
    assignedSupervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supervisor',
      default: null,
      index: true,
    },
    gpa: {
      type: Number,
      min: 0,
      max: 4,
    },
  },
  { timestamps: true }
);

studentSchema.index({ studentId: 'text', program: 'text' });

module.exports = mongoose.model('Student', studentSchema);
