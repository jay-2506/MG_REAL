const mongoose = require('mongoose');
const { VISIT_SLOTS, VISIT_STATUSES } = require('../constants/leadEnums');

const siteVisitSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      default: null,
    },
    visitorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    visitorEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Valid email required'],
    },
    visitorPhone: {
      type: String,
      required: true,
      trim: true,
      match: [/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Valid +91 Indian mobile number required'],
    },
    preferredDate: {
      type: Date,
      required: true,
      index: true,
    },
    preferredSlot: {
      type: String,
      enum: VISIT_SLOTS,
      required: true,
    },
    status: {
      type: String,
      enum: VISIT_STATUSES,
      default: 'requested',
      index: true,
    },
    assignedBroker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Broker',
      default: null,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 800,
      default: '',
    },
    consentAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (v) => v === true,
        message: 'Consent is required to schedule a site visit',
      },
    },
  },
  { timestamps: true }
);

siteVisitSchema.index({ status: 1, preferredDate: 1 });

module.exports = mongoose.model('SiteVisit', siteVisitSchema);
