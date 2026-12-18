const crypto = require('crypto');
const mongoose = require('mongoose');
const { Enquiry, LeadActivity, Property, SiteVisit, AuditLog } = require('../models');
const ApiError = require('../utils/ApiError');
const HTTP_STATUS = require('../constants/httpStatus');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const escapeRegex = require('../utils/escapeRegex');
const { sendEmail } = require('./emailService');
const { env } = require('../config/env');
const enquiryReceivedTemplate = require('../templates/emails/enquiryReceived');
const siteVisitUpdateTemplate = require('../templates/emails/siteVisitUpdate');
const { renderEmailLayout, escapeHtml } = require('../templates/emails/baseLayout');

function buildReferenceCode(prefix) {
  const datePart = new Date().toISOString().slice(0, 7).replace('-', '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

async function resolveOptionalProperty(propertyId) {
  if (!propertyId || !mongoose.Types.ObjectId.isValid(propertyId)) return null;
  return Property.findOne({ _id: propertyId, isArchived: false }).select('title slug locality');
}

async function createEnquiry(payload, user = null) {
  if (payload.website) {
    return { enquiry: { referenceCode: 'MG-ENQ-OK' }, spamBlocked: true };
  }

  const property = await resolveOptionalProperty(payload.propertyId);
  const referenceCode = buildReferenceCode('MG-ENQ');

  const enquiry = await Enquiry.create({
    referenceCode,
    propertyId: property ? property._id : null,
    userId: user ? user._id : null,
    name: payload.name,
    email: payload.email.toLowerCase().trim(),
    phone: payload.phone,
    enquiryType: payload.enquiryType,
    message: payload.message,
    preferredContactTime: payload.preferredContactTime || '',
    consentAccepted: payload.consentAccepted,
    consentTimestamp: new Date(),
    sourcePage: payload.sourcePage || '',
    status: 'new',
  });

  if (user) {
    await LeadActivity.create({
      enquiryId: enquiry._id,
      actorId: user._id,
      actionType: 'status_change',
      previousStatus: null,
      newStatus: 'new',
      note: 'Enquiry submitted by client.',
    });
  }

  const clientMail = enquiryReceivedTemplate({
    name: enquiry.name,
    referenceCode: enquiry.referenceCode,
    propertyTitle: property?.title || null,
  });
  await sendEmail({ to: enquiry.email, ...clientMail }).catch(() => {});

  if (env.ADVISORY_NOTIFICATION_EMAIL) {
    await sendEmail({
      to: env.ADVISORY_NOTIFICATION_EMAIL,
      subject: `New MG REALTY Enquiry (${enquiry.referenceCode})`,
      html: renderEmailLayout({
        eyebrow: 'New Lead Notification',
        title: `New Enquiry from ${enquiry.name}`,
        bodyHtml: `
          <p><strong>Reference:</strong> ${escapeHtml(enquiry.referenceCode)}</p>
          <p><strong>Client:</strong> ${escapeHtml(enquiry.name)} (${escapeHtml(enquiry.phone)} / ${escapeHtml(enquiry.email)})</p>
          <p><strong>Property:</strong> ${escapeHtml(property?.title || 'General Advisory')}</p>
          <p><strong>Message:</strong> ${escapeHtml(enquiry.message)}</p>
        `,
      }),
    }).catch(() => {});
  }

  const populated = await Enquiry.findById(enquiry._id)
    .populate('propertyId', 'title slug locality price rent transactionType')
    .lean();

  return { enquiry: populated, spamBlocked: false };
}

async function listEnquiries({ query = {}, user, isAdminView = false }) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = { isArchived: false };

  if (!isAdminView) {
    filter.userId = user._id;
  } else {
    if (query.status) filter.status = query.status;
    if (query.search) {
      const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { referenceCode: rx }];
    }
  }

  const [items, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('propertyId', 'title slug locality price rent transactionType')
      .populate('userId', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

async function getEnquiryDetail(id, { user, isAdminView = false }) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid enquiry ID.', 'INVALID_ID');
  }

  const enquiry = await Enquiry.findOne({ _id: id, isArchived: false })
    .populate('propertyId', 'title slug locality price rent transactionType')
    .populate('userId', 'fullName email phone')
    .lean();

  if (!enquiry) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found.', 'ENQUIRY_NOT_FOUND');
  }

  if (!isAdminView && String(enquiry.userId?._id || enquiry.userId) !== String(user._id)) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'Access denied.', 'FORBIDDEN');
  }

  const activities = await LeadActivity.find({ enquiryId: enquiry._id })
    .populate('actorId', 'fullName email role')
    .sort({ createdAt: -1 })
    .lean();

  return { enquiry, activities };
}

async function updateEnquiryStatus(id, { status, note }, adminUser) {
  const enquiry = await Enquiry.findOne({ _id: id, isArchived: false });
  if (!enquiry) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found.', 'ENQUIRY_NOT_FOUND');
  }

  const previousStatus = enquiry.status;
  enquiry.status = status;
  await enquiry.save();

  await LeadActivity.create({
    enquiryId: enquiry._id,
    actorId: adminUser._id,
    actionType: 'status_change',
    previousStatus,
    newStatus: status,
    note: note || `Status updated from ${previousStatus} to ${status}.`,
  });

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'LEAD_STATUS_UPDATED',
    targetModel: 'Enquiry',
    targetId: String(enquiry._id),
    metadata: { referenceCode: enquiry.referenceCode, previousStatus, newStatus: status },
  });

  return Enquiry.findById(enquiry._id)
    .populate('propertyId', 'title slug locality price rent transactionType')
    .lean();
}

async function addLeadNote(id, { note, followUpAt }, adminUser) {
  const enquiry = await Enquiry.findOne({ _id: id, isArchived: false });
  if (!enquiry) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found.', 'ENQUIRY_NOT_FOUND');
  }

  if (followUpAt) {
    enquiry.nextFollowUpAt = new Date(followUpAt);
    await enquiry.save();
  }

  const activity = await LeadActivity.create({
    enquiryId: enquiry._id,
    actorId: adminUser._id,
    actionType: followUpAt ? 'follow_up_scheduled' : 'note_added',
    note,
    followUpAt: followUpAt ? new Date(followUpAt) : null,
  });

  return activity;
}

async function connectWithEnquiry(id, { subject, message, markContacted }, adminUser) {
  const enquiry = await Enquiry.findOne({ _id: id, isArchived: false }).populate(
    'propertyId',
    'title slug locality'
  );
  if (!enquiry) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Enquiry not found.', 'ENQUIRY_NOT_FOUND');
  }

  const emailHtml = renderEmailLayout({
    preheader: subject,
    eyebrow: `MG REALTY Advisory · ${enquiry.referenceCode}`,
    title: subject,
    bodyHtml: `
      <p>Dear ${escapeHtml(enquiry.name)},</p>
      <p style="white-space:pre-line;">${escapeHtml(message)}</p>
      ${
        enquiry.propertyId?.title
          ? `<p style="margin-top:16px;font-size:12px;color:#4E5561;"><strong>Regarding:</strong> ${escapeHtml(
              enquiry.propertyId.title
            )} (${escapeHtml(enquiry.propertyId.locality)})</p>`
          : ''
      }
      <p style="margin-top:20px;">Warm regards,<br/><strong>MG REALTY Advisory Desk</strong><br/>Ahmedabad, Gujarat</p>
    `,
  });

  const emailResult = await sendEmail({
    to: enquiry.email,
    subject: `${subject} (${enquiry.referenceCode})`,
    html: emailHtml,
  });

  const previousStatus = enquiry.status;
  if (markContacted && enquiry.status === 'new') {
    enquiry.status = 'contacted';
    await enquiry.save();
  }

  await LeadActivity.create({
    enquiryId: enquiry._id,
    actorId: adminUser._id,
    actionType: 'note_added',
    previousStatus,
    newStatus: enquiry.status,
    note: `Admin outreach sent (${emailResult.sent ? 'Email delivered' : 'Logged - SMTP not configured'}): "${subject}" — ${message}`,
  });

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'ADMIN_CLIENT_OUTREACH',
    targetModel: 'Enquiry',
    targetId: String(enquiry._id),
    metadata: { referenceCode: enquiry.referenceCode, emailSent: emailResult.sent },
  });

  const updated = await Enquiry.findById(enquiry._id)
    .populate('propertyId', 'title slug locality price rent transactionType')
    .lean();

  return { enquiry: updated, emailResult };
}

async function createSiteVisit(payload, user = null) {
  if (payload.website) {
    return { visit: { referenceCode: 'MG-VST-OK' }, spamBlocked: true };
  }

  const property = await resolveOptionalProperty(payload.propertyId);
  if (!property) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      'Valid propertyId is required to schedule a site visit.',
      'PROPERTY_REQUIRED'
    );
  }

  const referenceCode = buildReferenceCode('MG-VST');
  const visit = await SiteVisit.create({
    referenceCode,
    propertyId: property._id,
    userId: user ? user._id : null,
    visitorName: payload.visitorName,
    visitorEmail: payload.visitorEmail.toLowerCase().trim(),
    visitorPhone: payload.visitorPhone,
    preferredDate: new Date(payload.preferredDate),
    preferredSlot: payload.preferredSlot,
    notes: payload.notes || '',
    consentAccepted: payload.consentAccepted,
    status: 'requested',
  });

  const mail = siteVisitUpdateTemplate({
    visitorName: visit.visitorName,
    referenceCode: visit.referenceCode,
    propertyTitle: property.title,
    dateText: new Date(visit.preferredDate).toDateString(),
    slot: visit.preferredSlot,
    status: 'Requested',
  });
  await sendEmail({ to: visit.visitorEmail, ...mail }).catch(() => {});

  const populated = await SiteVisit.findById(visit._id)
    .populate('propertyId', 'title slug locality')
    .lean();

  return { visit: populated, spamBlocked: false };
}

async function listSiteVisits({ user, isAdminView = false }) {
  const filter = isAdminView ? {} : { userId: user._id };
  return SiteVisit.find(filter)
    .populate('propertyId', 'title slug locality')
    .sort({ preferredDate: 1, createdAt: -1 })
    .lean();
}

async function updateSiteVisitStatus(id, { status, notes }, adminUser) {
  const visit = await SiteVisit.findById(id).populate('propertyId', 'title slug locality');
  if (!visit) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Site visit not found.', 'VISIT_NOT_FOUND');
  }

  visit.status = status;
  if (notes !== undefined) visit.notes = notes;
  await visit.save();

  const mail = siteVisitUpdateTemplate({
    visitorName: visit.visitorName,
    referenceCode: visit.referenceCode,
    propertyTitle: visit.propertyId?.title || 'MG REALTY Property',
    dateText: new Date(visit.preferredDate).toDateString(),
    slot: visit.preferredSlot,
    status,
  });
  await sendEmail({ to: visit.visitorEmail, ...mail }).catch(() => {});

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: adminUser.role,
    action: 'SITE_VISIT_UPDATED',
    targetModel: 'SiteVisit',
    targetId: String(visit._id),
    metadata: { referenceCode: visit.referenceCode, status },
  });

  return visit.toObject();
}

module.exports = {
  createEnquiry,
  listEnquiries,
  getEnquiryDetail,
  updateEnquiryStatus,
  addLeadNote,
  connectWithEnquiry,
  createSiteVisit,
  listSiteVisits,
  updateSiteVisitStatus,
};
