const express = require('express');
const propertyController = require('../../controllers/propertyController');
const authenticate = require('../../middlewares/authenticate');
const { authenticateAdmin } = require('../../middlewares/authenticate');
const { requireSingleAdmin } = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const { upload, verifyMagicBytes } = require('../../middlewares/upload');
const {
  createPropertyBodySchema,
  updatePropertyBodySchema,
  updatePropertyStatusBodySchema,
} = require('../../validators/propertyValidator');

const router = express.Router();

// Authenticated property viewing endpoints (website users must log in)
router.get('/', authenticate, propertyController.getProperties);

// Single-Admin protected management routes (isolated admin session)
router.get('/admin/all', authenticateAdmin, requireSingleAdmin, propertyController.getAdminProperties);
router.get('/admin/item/:id', authenticateAdmin, requireSingleAdmin, propertyController.getAdminPropertyById);
router.post(
  '/',
  authenticateAdmin,
  requireSingleAdmin,
  validate({ body: createPropertyBodySchema }),
  propertyController.createProperty
);
router.put(
  '/:id',
  authenticateAdmin,
  requireSingleAdmin,
  validate({ body: updatePropertyBodySchema }),
  propertyController.updateProperty
);
router.patch(
  '/:id/status',
  authenticateAdmin,
  requireSingleAdmin,
  validate({ body: updatePropertyStatusBodySchema }),
  propertyController.updatePropertyStatus
);
router.delete('/:id', authenticateAdmin, requireSingleAdmin, propertyController.deleteProperty);

router.post(
  '/:id/images',
  authenticateAdmin,
  requireSingleAdmin,
  upload.array('photos', 15),
  verifyMagicBytes,
  propertyController.uploadOrLinkImages
);
router.delete(
  '/:id/images/:imageId',
  authenticateAdmin,
  requireSingleAdmin,
  propertyController.removeImage
);

// Authenticated slug lookup last so /admin/* isn't captured as a slug
router.get('/:slug', authenticate, propertyController.getPropertyBySlug);

module.exports = router;
