const crypto = require('crypto');
const mongoose = require('mongoose');
const { Property, PropertyCategory, PropertyImage, AuditLog } = require('../models');
const slugify = require('../utils/slugify');
const escapeRegex = require('../utils/escapeRegex');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const {
  validateExternalImageUrl,
  uploadPropertyImageBuffer,
  deleteStoredImage,
} = require('./mediaService');

const TYPE_TO_CATEGORY_SLUG = {
  apartment: 'apartments-and-flats',
  villa: 'villas-and-independent-houses',
  independent_house: 'villas-and-independent-houses',
  residential_plot: 'residential-plots',
  new_project: 'new-development-projects',
  office: 'commercial-offices',
  shop: 'shops-and-showrooms',
  showroom: 'shops-and-showrooms',
  commercial_plot: 'commercial-plots',
};

async function resolveCategoryId(propertyType, segment) {
  const mappedSlug = TYPE_TO_CATEGORY_SLUG[propertyType];
  if (mappedSlug) {
    const existing = await PropertyCategory.findOne({ slug: mappedSlug });
    if (existing) return existing._id;
  }

  const fallback = await PropertyCategory.findOne({ segment });
  if (fallback) return fallback._id;

  const created = await PropertyCategory.create({
    name: `${segment === 'commercial' ? 'Commercial' : 'Residential'} ${propertyType.replace(/_/g, ' ')}`,
    slug: `${segment}-${propertyType}-${crypto.randomBytes(2).toString('hex')}`,
    segment,
  });
  return created._id;
}

async function generateUniqueSlug(title) {
  const base = slugify(title) || 'mg-realty-property';
  const suffix = crypto.randomBytes(3).toString('hex');
  const candidate = `${base}-${suffix}`;
  const exists = await Property.exists({ slug: candidate });
  return exists ? `${candidate}-${Date.now().toString(36)}` : candidate;
}

async function listPublicProperties(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });

  const filter = { isArchived: false, listingStatus: 'published' };
  if (query.segment) filter.segment = query.segment;
  if (query.transactionType) filter.transactionType = query.transactionType;
  if (query.propertyType) filter.propertyType = query.propertyType;
  if (query.locality) filter.locality = new RegExp(escapeRegex(query.locality), 'i');
  if (query.furnishing) filter.furnishing = query.furnishing;
  if (query.possessionStatus) filter.possessionStatus = query.possessionStatus;
  if (query.availabilityStatus) filter.availabilityStatus = query.availabilityStatus;
  if (query.bedrooms) filter.bedrooms = { $gte: Number(query.bedrooms) };
  if (query.bathrooms) filter.bathrooms = { $gte: Number(query.bathrooms) };
  if (query.minArea) filter.carpetArea = { $gte: Number(query.minArea) };

  if (query.minPrice || query.maxPrice) {
    const priceCond = {};
    if (query.minPrice) priceCond.$gte = Number(query.minPrice);
    if (query.maxPrice) priceCond.$lte = Number(query.maxPrice);
    filter.$or = [{ price: priceCond }, { rent: priceCond }];
  }

  let sort = { isFeatured: -1, createdAt: -1 };
  if (query.sort === 'price_asc') sort = { price: 1, rent: 1 };
  if (query.sort === 'price_desc') sort = { price: -1, rent: -1 };
  if (query.sort === 'area_desc') sort = { carpetArea: -1 };

  const [items, total] = await Promise.all([
    Property.find(filter)
      .populate('images')
      .populate('coverImage')
      .populate('category', 'name slug segment')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Property.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

async function listAdminProperties(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = { isArchived: false };
  if (query.listingStatus) filter.listingStatus = query.listingStatus;

  const [items, total] = await Promise.all([
    Property.find(filter)
      .populate('images')
      .populate('coverImage')
      .populate('category', 'name slug segment')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Property.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

async function getPropertyBySlug(slug) {
  const property = await Property.findOne({
    slug,
    isArchived: false,
    listingStatus: 'published',
  })
    .populate('images')
    .populate('coverImage')
    .populate('category', 'name slug segment')
    .lean();

  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }
  return property;
}

async function getPropertyByIdForAdmin(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid property ID.', 'INVALID_ID');
  }
  const property = await Property.findOne({ _id: id, isArchived: false })
    .populate('images')
    .populate('coverImage')
    .populate('category', 'name slug segment')
    .lean();

  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }
  return property;
}

async function createProperty(payload, adminUser) {
  const { imageLinks = [], ...fields } = payload;
  const categoryId = await resolveCategoryId(fields.propertyType, fields.segment);
  const slug = await generateUniqueSlug(`${fields.title} ${fields.locality}`);

  const property = await Property.create({
    ...fields,
    slug,
    category: categoryId,
    createdBy: adminUser._id,
    verificationStatus: 'unverified',
  });

  if (imageLinks.length > 0) {
    const createdImages = [];
    for (let i = 0; i < imageLinks.length; i += 1) {
      const safeUrl = validateExternalImageUrl(imageLinks[i].url);
      const imgDoc = await PropertyImage.create({
        propertyId: property._id,
        sourceType: 'link',
        cloudinaryPublicId: null,
        url: safeUrl,
        altText: imageLinks[i].altText || fields.title,
        sortOrder: i,
        isCover: i === 0,
        uploadedBy: adminUser._id,
      });
      createdImages.push(imgDoc._id);
    }
    property.images = createdImages;
    property.coverImage = createdImages[0];
    await property.save();
  }

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'PROPERTY_CREATED',
    targetModel: 'Property',
    targetId: String(property._id),
    metadata: { title: property.title, listingStatus: property.listingStatus },
  });

  return Property.findById(property._id).populate('images').populate('coverImage').lean();
}

async function updateProperty(id, payload, adminUser) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid property ID.', 'INVALID_ID');
  }
  const property = await Property.findOne({ _id: id, isArchived: false });
  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }

  const updates = { ...payload };
  delete updates.imageLinks;
  if (updates.propertyType || updates.segment) {
    updates.category = await resolveCategoryId(
      updates.propertyType || property.propertyType,
      updates.segment || property.segment
    );
  }

  Object.assign(property, updates);
  await property.save();

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'PROPERTY_UPDATED',
    targetModel: 'Property',
    targetId: String(property._id),
    metadata: { title: property.title },
  });

  return Property.findById(property._id).populate('images').populate('coverImage').lean();
}

async function updatePropertyStatus(id, updates, adminUser) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid property ID.', 'INVALID_ID');
  }
  const property = await Property.findOneAndUpdate(
    { _id: id, isArchived: false },
    { $set: updates },
    { new: true }
  )
    .populate('images')
    .populate('coverImage')
    .lean();

  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'PROPERTY_STATUS_UPDATED',
    targetModel: 'Property',
    targetId: String(id),
    metadata: updates,
  });

  return property;
}

async function archiveProperty(id, adminUser) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid property ID.', 'INVALID_ID');
  }
  const property = await Property.findOneAndUpdate(
    { _id: id, isArchived: false },
    { $set: { isArchived: true, archivedAt: new Date(), listingStatus: 'archived' } },
    { new: true }
  );

  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'PROPERTY_ARCHIVED',
    targetModel: 'Property',
    targetId: String(id),
  });

  return property;
}

async function addPropertyImages({ propertyId, files = [], imageLinks = [], coverImageId, order }, adminUser) {
  const property = await Property.findOne({ _id: propertyId, isArchived: false });
  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }

  let nextSort = property.images.length;
  const newlyCreatedIds = [];

  for (const file of files) {
    const uploaded = await uploadPropertyImageBuffer(file);
    const imgDoc = await PropertyImage.create({
      propertyId: property._id,
      sourceType: 'upload',
      cloudinaryPublicId: uploaded.cloudinaryPublicId,
      url: uploaded.url,
      altText: property.title,
      width: uploaded.width,
      height: uploaded.height,
      sortOrder: nextSort,
      isCover: property.images.length === 0 && newlyCreatedIds.length === 0,
      uploadedBy: adminUser._id,
    });
    newlyCreatedIds.push(imgDoc._id);
    nextSort += 1;
  }

  for (const link of imageLinks) {
    const safeUrl = validateExternalImageUrl(link.url);
    const imgDoc = await PropertyImage.create({
      propertyId: property._id,
      sourceType: 'link',
      cloudinaryPublicId: null,
      url: safeUrl,
      altText: link.altText || property.title,
      sortOrder: nextSort,
      isCover: property.images.length === 0 && newlyCreatedIds.length === 0,
      uploadedBy: adminUser._id,
    });
    newlyCreatedIds.push(imgDoc._id);
    nextSort += 1;
  }

  if (newlyCreatedIds.length > 0) {
    property.images.push(...newlyCreatedIds);
    if (!property.coverImage) {
      property.coverImage = property.images[0];
    }
  }

  if (Array.isArray(order) && order.length > 0) {
    const ownedSet = new Set(property.images.map((imgId) => String(imgId)));
    const safeOrder = order.filter((imgId) => ownedSet.has(String(imgId)));
    if (safeOrder.length > 0) {
      for (let i = 0; i < safeOrder.length; i += 1) {
        await PropertyImage.updateOne(
          { _id: safeOrder[i], propertyId: property._id },
          { $set: { sortOrder: i } }
        );
      }
      const remaining = property.images.filter((imgId) => !safeOrder.includes(String(imgId)));
      property.images = [...safeOrder, ...remaining];
    }
  }

  if (coverImageId) {
    const ownedSet = new Set(property.images.map((imgId) => String(imgId)));
    if (!ownedSet.has(String(coverImageId))) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Selected cover image does not belong to this property.',
        'INVALID_IMAGE_OWNER'
      );
    }
    await PropertyImage.updateMany({ propertyId: property._id }, { $set: { isCover: false } });
    await PropertyImage.updateOne(
      { _id: coverImageId, propertyId: property._id },
      { $set: { isCover: true } }
    );
    property.coverImage = coverImageId;
  }

  await property.save();

  return Property.findById(property._id)
    .populate({ path: 'images', options: { sort: { sortOrder: 1 } } })
    .populate('coverImage')
    .lean();
}

async function removePropertyImage(propertyId, imageId) {
  const property = await Property.findOne({ _id: propertyId, isArchived: false });
  if (!property) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Property not found.', 'PROPERTY_NOT_FOUND');
  }

  const imageDoc = await PropertyImage.findOne({ _id: imageId, propertyId: property._id });
  if (!imageDoc) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Image not found.', 'IMAGE_NOT_FOUND');
  }

  await deleteStoredImage(imageDoc);
  await imageDoc.deleteOne();

  property.images = property.images.filter((id) => String(id) !== String(imageId));
  if (String(property.coverImage) === String(imageId)) {
    property.coverImage = property.images[0] || null;
    if (property.coverImage) {
      await PropertyImage.updateOne({ _id: property.coverImage }, { $set: { isCover: true } });
    }
  }
  await property.save();

  return Property.findById(property._id)
    .populate({ path: 'images', options: { sort: { sortOrder: 1 } } })
    .populate('coverImage')
    .lean();
}

module.exports = {
  listPublicProperties,
  listAdminProperties,
  getPropertyBySlug,
  getPropertyByIdForAdmin,
  createProperty,
  updateProperty,
  updatePropertyStatus,
  archiveProperty,
  addPropertyImages,
  removePropertyImage,
};
