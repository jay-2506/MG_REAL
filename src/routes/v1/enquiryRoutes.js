const express = require('express');
const enquiryController = require('../../controllers/enquiryController');
const authenticate = require('../../middlewares/authenticate');
const { authenticateAdmin } = require('../../middlewares/authenticate');
const attachOptionalUser = require('../../middlewares/attachOptionalUser');
const { requireSingleAdmin } = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const { publicFormLimiter } = require('../../middlewares/rateLimiters');
const {
  createEnquiryBodySchema,
  updateEnquiryStatusBodySchema,
} = require('../../validators/enquiryValidator');

const router = express.Router();

router.post(
  '/',
  publicFormLimiter,
  attachOptionalUser,
  validate({ body: createEnquiryBodySchema }),
  enquiryController.createEnquiry
);
router.get('/', authenticate, enquiryController.getEnquiries);
router.get('/:id', authenticate, enquiryController.getEnquiryById);
router.patch(
  '/:id/status',
  authenticateAdmin,
  requireSingleAdmin,
  validate({ body: updateEnquiryStatusBodySchema }),
  enquiryController.updateEnquiryStatus
);

module.exports = router;
