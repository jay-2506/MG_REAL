const mongoose = require('mongoose');
const { ENQUIRY_TYPES, LEAD_STATUSES } = require('../constants/leadEnums');

const enquirySchema = new mongoose.Schema(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      default: null,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Optional so guest enquiries never require registration
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Valid email required'],
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Valid +91 Indian mobile number required'],
    },
    enquiryType: {
      type: String,
      enum: ENQUIRY_TYPES,
      default: 'contact_advisor',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    preferredContactTime: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'new',
      index: true,
    },
    assignedBroker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Broker',
      default: null,
      index: true,
    },
    nextFollowUpAt: {
      type: Date,
      default: null,
    },
    consentAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v) => v === true,
        message: 'Explicit privacy consent is required',
      },
    },
    consentTimestamp: {
      type: Date,
      default: Date.now,
    },
    sourcePage: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

enquirySchema.index({ status: 1, assignedBroker: 1, createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
