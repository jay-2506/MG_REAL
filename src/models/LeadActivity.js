const mongoose = require('mongoose');
const { LEAD_ACTION_TYPES, LEAD_STATUSES } = require('../constants/leadEnums');

const leadActivitySchema = new mongoose.Schema(
  {
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: true,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actionType: {
      type: String,
      enum: LEAD_ACTION_TYPES,
      required: true,
    },
    previousStatus: {
      type: String,
      enum: [...LEAD_STATUSES, null],
      default: null,
    },
    newStatus: {
      type: String,
      enum: [...LEAD_STATUSES, null],
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    followUpAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

leadActivitySchema.index({ enquiryId: 1, createdAt: -1 });

module.exports = mongoose.model('LeadActivity', leadActivitySchema);
