const mongoose = require('mongoose');

const propertyImageSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    sourceType: {
      type: String,
      enum: ['upload', 'link'],
      default: 'upload',
    },
    cloudinaryPublicId: {
      type: String,
      trim: true,
      default: null,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    altText: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    sortOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    isCover: {
      type: Boolean,
      default: false,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

propertyImageSchema.index({ propertyId: 1, sortOrder: 1 });

module.exports = mongoose.model('PropertyImage', propertyImageSchema);
