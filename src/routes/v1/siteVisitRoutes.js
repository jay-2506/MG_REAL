const express = require('express');
const enquiryController = require('../../controllers/enquiryController');
const authenticate = require('../../middlewares/authenticate');
const { authenticateAdmin } = require('../../middlewares/authenticate');
const attachOptionalUser = require('../../middlewares/attachOptionalUser');
const { requireSingleAdmin } = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const { publicFormLimiter } = require('../../middlewares/rateLimiters');
const {
  createSiteVisitBodySchema,
  updateSiteVisitBodySchema,
} = require('../../validators/enquiryValidator');

const router = express.Router();

router.post(
  '/',
  publicFormLimiter,
  attachOptionalUser,
  validate({ body: createSiteVisitBodySchema }),
  enquiryController.createSiteVisit
);
router.get('/', authenticate, enquiryController.getSiteVisits);
router.patch(
  '/:id',
  authenticateAdmin,
  requireSingleAdmin,
  validate({ body: updateSiteVisitBodySchema }),
  enquiryController.updateSiteVisit
);

module.exports = router;
