const mongoose = require('mongoose');

const supervisorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    staffId: {
      type: String,
      required: [true, 'Staff ID is required'],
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
    title: {
      type: String,
      enum: ['Prof.', 'Assoc. Prof.', 'Asst. Prof.', 'Dr.', 'Mr.', 'Ms.'],
      default: 'Dr.',
    },
    academicPosition: {
      type: String,
      trim: true,
      default: 'Senior Lecturer',
    },
    qualifications: {
      type: String,
      required: [true, 'Academic qualifications are required'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    researchInterests: {
      type: [String],
      default: [],
    },
    experience: {
      type: Number,
      default: 5,
      min: 0,
      max: 60,
    },
    employmentStatus: {
      type: String,
      enum: ['Full-Time', 'Part-Time', 'Visiting', 'On Leave', 'Inactive'],
      default: 'Full-Time',
    },
    maxStudents: {
      type: Number,
      default: 8,
      min: 1,
      max: 30,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

supervisorSchema.index({ staffId: 'text', specialization: 'text', researchInterests: 'text' });

module.exports = mongoose.model('Supervisor', supervisorSchema);
