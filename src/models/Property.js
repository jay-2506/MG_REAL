const mongoose = require('mongoose');
const {
  PROPERTY_SEGMENTS,
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
  AREA_UNITS,
  FURNISHING_STATUSES,
  POSSESSION_STATUSES,
  VERIFICATION_STATUSES,
  AVAILABILITY_STATUSES,
  LISTING_STATUSES,
} = require('../constants/propertyEnums');

const commercialDetailsSchema = new mongoose.Schema(
  {
    frontageFt: { type: Number, min: 0, default: null },
    parkingSlots: { type: Number, min: 0, default: 0 },
    permittedUse: { type: String, trim: true, maxlength: 200, default: '' },
    leaseTerms: { type: String, trim: true, maxlength: 300, default: '' },
    lockInMonths: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: 5,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 20,
      maxlength: 5000,
    },
    segment: {
      type: String,
      enum: PROPERTY_SEGMENTS,
      required: true,
      index: true,
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PropertyCategory',
      required: true,
      index: true,
    },
    price: {
      type: Number,
      min: 0,
      default: 0,
      index: true,
    },
    rent: {
      type: Number,
      min: 0,
      default: 0,
      index: true,
    },
    maintenance: {
      type: Number,
      min: 0,
      default: 0,
    },
    carpetArea: {
      type: Number,
      required: [true, 'Carpet area is required'],
      min: 1,
    },
    builtUpArea: {
      type: Number,
      min: 0,
      default: 0,
    },
    areaUnit: {
      type: String,
      enum: AREA_UNITS,
      default: 'sqft',
    },
    plotAreaSqYd: {
      type: Number,
      min: 0,
      default: null,
    },
    bedrooms: {
      type: Number,
      min: 0,
      default: 0,
      index: true,
    },
    bathrooms: {
      type: Number,
      min: 0,
      default: 0,
    },
    floor: {
      type: String,
      trim: true,
      maxlength: 50,
      default: '',
    },
    totalFloors: {
      type: Number,
      min: 0,
      default: 0,
    },
    furnishing: {
      type: String,
      enum: FURNISHING_STATUSES,
      default: 'unfurnished',
      index: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    locality: {
      type: String,
      required: [true, 'Locality is required'],
      trim: true,
      index: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      default: 'Ahmedabad',
    },
    address: {
      type: String,
      required: [true, 'Address or precinct is required'],
      trim: true,
      maxlength: 300,
    },
    hideExactAddress: {
      type: Boolean,
      default: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [72.5714, 23.0225], // Ahmedabad center fallback
        validate: {
          validator: (val) =>
            Array.isArray(val) &&
            val.length === 2 &&
            val[0] >= -180 &&
            val[0] <= 180 &&
            val[1] >= -90 &&
            val[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    images: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PropertyImage',
      },
    ],
    coverImage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PropertyImage',
      default: null,
    },
    reraNumber: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    possessionStatus: {
      type: String,
      enum: POSSESSION_STATUSES,
      default: 'ready_to_move',
      index: true,
    },
    documentationStatus: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'unverified', // Never auto-mark verified
      index: true,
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
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: 'available',
      index: true,
    },
    listingStatus: {
      type: String,
      enum: LISTING_STATUSES,
      default: 'draft',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    commercialDetails: {
      type: commercialDetailsSchema,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedBroker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Broker',
      default: null,
      index: true,
    },
    seo: {
      metaTitle: { type: String, trim: true, maxlength: 160, default: '' },
      metaDescription: { type: String, trim: true, maxlength: 320, default: '' },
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

// Geospatial, full-text, and compound search indexes
propertySchema.index({ coordinates: '2dsphere' });
propertySchema.index(
  { title: 'text', locality: 'text', description: 'text', address: 'text' },
  { weights: { title: 5, locality: 4, address: 2, description: 1 } }
);
propertySchema.index({
  isArchived: 1,
  listingStatus: 1,
  segment: 1,
  transactionType: 1,
  locality: 1,
  price: 1,
});
propertySchema.index({ isArchived: 1, listingStatus: 1, isFeatured: -1, createdAt: -1 });

module.exports = mongoose.model('Property', propertySchema);
