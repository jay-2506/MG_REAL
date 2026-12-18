const mongoose = require('mongoose');

/**
 * Only genuine, admin-approved testimonials with isPublished: true
 * are ever exposed publicly.
 */
const testimonialSchema = new mongoose.Schema(
  {
    clientName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    localityOrContext: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Ahmedabad',
    },
    quote: {
      type: String,
      required: true,
      trim: true,
      maxlength: 800,
    },
    propertyType: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

testimonialSchema.index({ status: 1, isPublished: 1, createdAt: -1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
