const express = require('express');
const publicController = require('../../controllers/publicController');
const validate = require('../../middlewares/validate');
const { publicFormLimiter } = require('../../middlewares/rateLimiters');
const { dataRequestBodySchema } = require('../../validators/publicValidator');

const router = express.Router();

router.get('/categories', publicController.getCategories);
router.get('/testimonials', publicController.getApprovedTestimonials);
router.post(
  '/data-requests',
  publicFormLimiter,
  validate({ body: dataRequestBodySchema }),
  publicController.submitDataRequest
);

module.exports = router;
