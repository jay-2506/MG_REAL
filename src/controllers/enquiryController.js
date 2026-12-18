const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const HTTP_STATUS = require('../constants/httpStatus');
const enquiryService = require('../services/enquiryService');
const { env } = require('../config/env');
const { ADMIN_ROLES } = require('../constants/roles');

function isDesignatedAdmin(user) {
  if (!user) return false;
  const emailMatch =
    env.SINGLE_ADMIN_EMAIL &&
    user.email.toLowerCase().trim() === env.SINGLE_ADMIN_EMAIL.toLowerCase().trim();
  return Boolean(ADMIN_ROLES.includes(user.role) && emailMatch);
}

const createEnquiry = asyncHandler(async (req, res) => {
  const { enquiry } = await enquiryService.createEnquiry(req.body, req.user || null);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Enquiry submitted successfully',
    data: { enquiry },
  });
});

const getEnquiries = asyncHandler(async (req, res) => {
  const { items, meta } = await enquiryService.listEnquiries({
    query: req.query,
    user: req.user,
    isAdminView: isDesignatedAdmin(req.user),
  });
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Enquiries fetched',
    data: { enquiries: items },
    meta,
  });
});

const getEnquiryById = asyncHandler(async (req, res) => {
  const result = await enquiryService.getEnquiryDetail(req.params.id, {
    user: req.user,
    isAdminView: isDesignatedAdmin(req.user),
  });
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Enquiry details fetched',
    data: result,
  });
});

const updateEnquiryStatus = asyncHandler(async (req, res) => {
  const enquiry = await enquiryService.updateEnquiryStatus(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Enquiry status updated',
    data: { enquiry },
  });
});

const addLeadNote = asyncHandler(async (req, res) => {
  const activity = await enquiryService.addLeadNote(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Internal note added',
    data: { activity },
  });
});

const replyToLead = asyncHandler(async (req, res) => {
  const result = await enquiryService.connectWithEnquiry(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: result.emailResult.sent
      ? 'Response email sent to client'
      : 'Client outreach logged (configure SMTP in server/.env to dispatch live emails)',
    data: result,
  });
});

const createSiteVisit = asyncHandler(async (req, res) => {
  const { visit } = await enquiryService.createSiteVisit(req.body, req.user || null);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Site visit request submitted',
    data: { visit },
  });
});

const getSiteVisits = asyncHandler(async (req, res) => {
  const visits = await enquiryService.listSiteVisits({
    user: req.user,
    isAdminView: isDesignatedAdmin(req.user),
  });
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Site visits fetched',
    data: { visits },
  });
});

const updateSiteVisit = asyncHandler(async (req, res) => {
  const visit = await enquiryService.updateSiteVisitStatus(req.params.id, req.body, req.user);
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Site visit updated',
    data: { visit },
  });
});

module.exports = {
  createEnquiry,
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
  addLeadNote,
  replyToLead,
  createSiteVisit,
  getSiteVisits,
  updateSiteVisit,
};
