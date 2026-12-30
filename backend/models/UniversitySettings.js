const mongoose = require('mongoose');

const universitySettingsSchema = new mongoose.Schema(
  {
    universityName: {
      type: String,
      required: true,
      trim: true,
      default: 'University Research & Graduate Studies',
    },
    shortName: {
      type: String,
      trim: true,
      default: 'URTMS',
    },
    logo: {
      type: String,
      default: '',
    },
    favicon: {
      type: String,
      default: '',
    },
    motto: {
      type: String,
      trim: true,
      default: 'Advancing Knowledge Through Rigorous Inquiry',
    },
    description: {
      type: String,
      trim: true,
      default: 'Centralized platform for graduate research proposals, supervision, thesis examination, and defense governance.',
    },
    email: {
      type: String,
      trim: true,
      default: 'research@university.edu',
    },
    phone: {
      type: String,
      trim: true,
      default: '+1-555-0100',
    },
    website: {
      type: String,
      trim: true,
      default: 'https://www.university.edu',
    },
    address: {
      type: String,
      trim: true,
      default: '100 Academic Way, Graduate Research Complex',
    },
    country: {
      type: String,
      trim: true,
      default: 'United States',
    },
    city: {
      type: String,
      trim: true,
      default: 'Cambridge',
    },
    primaryColor: {
      type: String,
      default: '#4f46e5',
    },
    secondaryColor: {
      type: String,
      default: '#0f172a',
    },
    accentColor: {
      type: String,
      default: '#10b981',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UniversitySettings', universitySettingsSchema);
