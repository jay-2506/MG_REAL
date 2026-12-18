const { z } = require('zod');
const {
  PROPERTY_SEGMENTS,
  PROPERTY_TYPES,
  TRANSACTION_TYPES,
  AREA_UNITS,
  FURNISHING_STATUSES,
  POSSESSION_STATUSES,
  AVAILABILITY_STATUSES,
  LISTING_STATUSES,
} = require('../constants/propertyEnums');

const imageLinkItemSchema = z.object({
  url: z.string().trim().url('Provide a valid http/https image URL'),
  altText: z.string().trim().max(200).optional().default(''),
});

const createPropertyBodySchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(5000),
  segment: z.enum(PROPERTY_SEGMENTS),
  propertyType: z.enum(PROPERTY_TYPES),
  transactionType: z.enum(TRANSACTION_TYPES),
  price: z.coerce.number().min(0).default(0),
  rent: z.coerce.number().min(0).default(0),
  maintenance: z.coerce.number().min(0).default(0),
  carpetArea: z.coerce.number().positive(),
  builtUpArea: z.coerce.number().min(0).default(0),
  areaUnit: z.enum(AREA_UNITS).default('sqft'),
  plotAreaSqYd: z.coerce.number().min(0).nullable().optional(),
  bedrooms: z.coerce.number().min(0).default(0),
  bathrooms: z.coerce.number().min(0).default(0),
  floor: z.string().trim().max(50).optional().default(''),
  totalFloors: z.coerce.number().min(0).default(0),
  furnishing: z.enum(FURNISHING_STATUSES).default('unfurnished'),
  amenities: z.array(z.string().trim().max(80)).max(30).optional().default([]),
  locality: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(80).default('Ahmedabad'),
  address: z.string().trim().min(5).max(300),
  reraNumber: z.string().trim().max(80).nullable().optional(),
  possessionStatus: z.enum(POSSESSION_STATUSES).default('ready_to_move'),
  documentationStatus: z.string().trim().max(240).optional().default(''),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).default('available'),
  listingStatus: z.enum(LISTING_STATUSES).default('published'),
  isFeatured: z.boolean().optional().default(false),
  imageLinks: z.array(imageLinkItemSchema).max(15).optional().default([]),
  seo: z
    .object({
      metaTitle: z.string().trim().max(160).optional().default(''),
      metaDescription: z.string().trim().max(320).optional().default(''),
    })
    .optional(),
});

const updatePropertyBodySchema = createPropertyBodySchema.partial();

const updatePropertyStatusBodySchema = z.object({
  listingStatus: z.enum(LISTING_STATUSES).optional(),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).optional(),
  isFeatured: z.boolean().optional(),
});

const addImageLinksBodySchema = z.object({
  imageLinks: z.array(imageLinkItemSchema).min(1).max(15).optional(),
  coverImageId: z.string().trim().optional(),
  order: z.array(z.string().trim()).optional(),
});

module.exports = {
  createPropertyBodySchema,
  updatePropertyBodySchema,
  updatePropertyStatusBodySchema,
  addImageLinksBodySchema,
};
