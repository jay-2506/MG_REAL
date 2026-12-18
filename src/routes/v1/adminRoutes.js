const express = require('express');
const propertyController = require('../../controllers/propertyController');
const enquiryController = require('../../controllers/enquiryController');
const { authenticateAdmin } = require('../../middlewares/authenticate');
const { requireSingleAdmin } = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const {
  addLeadNoteBodySchema,
  replyToLeadBodySchema,
  updateEnquiryStatusBodySchema,
  updateSiteVisitBodySchema,
} = require('../../validators/enquiryValidator');

const router = express.Router();

router.use(authenticateAdmin, requireSingleAdmin);

router.get('/dashboard', propertyController.getAdminOverview);
router.get('/leads', enquiryController.getEnquiries);
router.get('/leads/:id', enquiryController.getEnquiryById);
router.patch(
  '/leads/:id/status',
  validate({ body: updateEnquiryStatusBodySchema }),
  enquiryController.updateEnquiryStatus
);
router.post(
  '/leads/:id/notes',
  validate({ body: addLeadNoteBodySchema }),
  enquiryController.addLeadNote
);
router.post(
  '/leads/:id/reply',
  validate({ body: replyToLeadBodySchema }),
  enquiryController.replyToLead
);
router.get('/visits', enquiryController.getSiteVisits);
router.patch(
  '/visits/:id',
  validate({ body: updateSiteVisitBodySchema }),
  enquiryController.updateSiteVisit
);

module.exports = router;
