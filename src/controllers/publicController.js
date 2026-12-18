const crypto = require('crypto');
const mongoose = require('mongoose');
const { PropertyCategory, Testimonial, AuditLog } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const HTTP_STATUS = require('../constants/httpStatus');
const { sendEmail } = require('../services/emailService');
const dataRequestAckTemplate = require('../templates/emails/dataRequestAck');

const getHealth = asyncHandler(async (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'MG REALTY API is operational',
    data: {
      status: 'ok',
      database: dbReady ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    },
  });
});

const getCategories = asyncHandler(async (_req, res) => {
  const categories = await PropertyCategory.find({ isActive: true })
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Active categories fetched',
    data: { categories },
  });
});

const getApprovedTestimonials = asyncHandler(async (_req, res) => {
  const testimonials = await Testimonial.find({
    status: 'approved',
    isPublished: true,
  })
    .select('clientName localityOrContext quote propertyType approvedAt')
    .sort({ approvedAt: -1 })
    .lean();

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Approved testimonials fetched',
    data: { testimonials },
  });
});

const submitDataRequest = asyncHandler(async (req, res) => {
  const { fullName, email, phone, requestType, details, website } = req.body;

  // Silently succeed on honeypot trigger without logging
  if (website) {
    return ApiResponse.send(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Request received',
      data: { referenceCode: 'MG-DPDP-OK' },
    });
  }

  const referenceCode = `MG-DPDP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  await AuditLog.create({
    actorId: req.user?._id || null,
    actorRole: req.user?.role || 'public',
    action: 'DPDP_DATA_REQUEST_SUBMITTED',
    targetModel: 'User',
    targetId: email,
    metadata: {
      referenceCode,
      requestType,
      phoneLast4: phone.slice(-4),
      detailsLength: details.length,
    },
    ipAddress: req.ip,
    userAgent: req.get('user-agent') || '',
  });

  const emailContent = dataRequestAckTemplate({ fullName, referenceCode, requestType });
  await sendEmail({ to: email, ...emailContent });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Your DPDP data request has been logged',
    data: { referenceCode },
  });
});

module.exports = {
  getHealth,
  getCategories,
  getApprovedTestimonials,
  submitDataRequest,
};
