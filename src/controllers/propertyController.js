const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const HTTP_STATUS = require('../constants/httpStatus');
const propertyService = require('../services/propertyService');
const { Property, Enquiry, SiteVisit, AuditLog } = require('../models');

const getProperties = asyncHandler(async (req, res) => {
  const { items, meta } = await propertyService.listPublicProperties(req.query);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Properties fetched',
    data: { properties: items },
    meta,
  });
});

const getAdminProperties = asyncHandler(async (req, res) => {
  const { items, meta } = await propertyService.listAdminProperties(req.query);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin properties fetched',
    data: { properties: items },
    meta,
  });
});

const getPropertyBySlug = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyBySlug(req.params.slug);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Property fetched',
    data: { property },
  });
});

const getAdminPropertyById = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyByIdForAdmin(req.params.id);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin property fetched',
    data: { property },
  });
});

const createProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.createProperty(req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Property created successfully',
    data: { property },
  });
});

const updateProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.updateProperty(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Property updated successfully',
    data: { property },
  });
});

const updatePropertyStatus = asyncHandler(async (req, res) => {
  const property = await propertyService.updatePropertyStatus(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Property status updated',
    data: { property },
  });
});

const deleteProperty = asyncHandler(async (req, res) => {
  await propertyService.archiveProperty(req.params.id, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Property archived successfully',
  });
});

const uploadOrLinkImages = asyncHandler(async (req, res) => {
  let parsedLinks = req.body.imageLinks;
  if (typeof parsedLinks === 'string') {
    try {
      parsedLinks = JSON.parse(parsedLinks);
    } catch {
      parsedLinks = [];
    }
  }

  let parsedOrder = req.body.order;
  if (typeof parsedOrder === 'string') {
    try {
      parsedOrder = JSON.parse(parsedOrder);
    } catch {
      parsedOrder = undefined;
    }
  }

  const property = await propertyService.addPropertyImages(
    {
      propertyId: req.params.id,
      files: req.files || [],
      imageLinks: Array.isArray(parsedLinks) ? parsedLinks : [],
      coverImageId: req.body.coverImageId,
      order: parsedOrder,
    },
    req.user
  );

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Property images updated',
    data: { property },
  });
});

const removeImage = asyncHandler(async (req, res) => {
  const property = await propertyService.removePropertyImage(req.params.id, req.params.imageId);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Image removed',
    data: { property },
  });
});

const getAdminOverview = asyncHandler(async (_req, res) => {
  const [totalProperties, activeListings, draftListings, totalEnquiries, newLeads, scheduledVisits, recentLogs] =
    await Promise.all([
      Property.countDocuments({ isArchived: false }),
      Property.countDocuments({ isArchived: false, listingStatus: 'published' }),
      Property.countDocuments({ isArchived: false, listingStatus: 'draft' }),
      Enquiry.countDocuments({ isArchived: false }),
      Enquiry.countDocuments({ isArchived: false, status: 'new' }),
      SiteVisit.countDocuments({ status: { $in: ['requested', 'confirmed'] } }),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin overview fetched',
    data: {
      metrics: {
        totalProperties,
        activeListings,
        draftListings,
        totalEnquiries,
        newLeads,
        scheduledVisits,
      },
      recentLogs,
    },
  });
});

module.exports = {
  getProperties,
  getAdminProperties,
  getPropertyBySlug,
  getAdminPropertyById,
  createProperty,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  uploadOrLinkImages,
  removeImage,
  getAdminOverview,
};
