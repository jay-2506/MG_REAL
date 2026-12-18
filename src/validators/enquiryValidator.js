const { z } = require('zod');
const {
  ENQUIRY_TYPES,
  LEAD_STATUSES,
  VISIT_SLOTS,
  VISIT_STATUSES,
} = require('../constants/leadEnums');
const { EMAIL_REGEX, INDIAN_PHONE_REGEX } = require('./authValidator');

const createEnquiryBodySchema = z.object({
  propertyId: z.string().trim().optional().nullable(),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().regex(EMAIL_REGEX, 'Valid email address required.'),
  phone: z.string().trim().regex(INDIAN_PHONE_REGEX, 'Valid +91 Indian mobile number required.'),
  enquiryType: z.enum(ENQUIRY_TYPES).default('contact_advisor'),
  message: z.string().trim().min(10).max(2000),
  preferredContactTime: z.string().trim().max(100).optional().default(''),
  consentAccepted: z.literal(true),
  sourcePage: z.string().trim().max(240).optional().default(''),
  website: z.string().max(0).optional().default(''), // Honeypot
});

const updateEnquiryStatusBodySchema = z.object({
  status: z.enum(LEAD_STATUSES),
  note: z.string().trim().max(1000).optional().default(''),
});

const addLeadNoteBodySchema = z.object({
  note: z.string().trim().min(2).max(2000),
  followUpAt: z.string().datetime().optional().nullable(),
});

const replyToLeadBodySchema = z.object({
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(3000),
  markContacted: z.boolean().optional().default(true),
});

const createSiteVisitBodySchema = z.object({
  propertyId: z.string().trim().min(1),
  visitorName: z.string().trim().min(2).max(100),
  visitorEmail: z.string().trim().regex(EMAIL_REGEX, 'Valid email address required.'),
  visitorPhone: z
    .string()
    .trim()
    .regex(INDIAN_PHONE_REGEX, 'Valid +91 Indian mobile number required.'),
  preferredDate: z.string().min(1),
  preferredSlot: z.enum(VISIT_SLOTS),
  notes: z.string().trim().max(800).optional().default(''),
  consentAccepted: z.literal(true),
  website: z.string().max(0).optional().default(''),
});

const updateSiteVisitBodySchema = z.object({
  status: z.enum(VISIT_STATUSES),
  notes: z.string().trim().max(800).optional(),
});

module.exports = {
  createEnquiryBodySchema,
  updateEnquiryStatusBodySchema,
  addLeadNoteBodySchema,
  replyToLeadBodySchema,
  createSiteVisitBodySchema,
  updateSiteVisitBodySchema,
};
