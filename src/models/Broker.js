const mongoose = require('mongoose');
const { VERIFICATION_STATUSES } = require('../constants/propertyEnums');

/**
 * Future-ready Broker profile supporting multi-broker marketplace expansion
 * (approval workflow, service localities, specialties, and subscription tier).
 */
const brokerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    reraAgentId: {
      type: String,
      trim: true,
      default: null,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    specialties: {
      type: [String],
      default: [],
    },
    serviceLocalities: {
      type: [String],
      default: [],
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'suspended'],
      default: 'pending',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'unverified',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    subscriptionTier: {
      type: String,
      enum: ['standard', 'featured', 'enterprise'],
      default: 'standard',
    },
    commissionRatePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Broker', brokerSchema);
