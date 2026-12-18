const express = require('express');
const authController = require('../../controllers/authController');
const authenticate = require('../../middlewares/authenticate');
const { authenticateAdmin } = require('../../middlewares/authenticate');
const { requireSingleAdmin } = require('../../middlewares/authorize');
const validate = require('../../middlewares/validate');
const { authLimiter, passwordResetLimiter } = require('../../middlewares/rateLimiters');
const {
  registerBodySchema,
  loginBodySchema,
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  updateMeBodySchema,
} = require('../../validators/authValidator');

const { getCsrfToken } = require('../../middlewares/csrfProtection');

const router = express.Router();

// CSRF token for frontends hosted on a different domain than the API
router.get('/csrf', getCsrfToken);

// Website Customer Auth (mg_access / mg_refresh)
router.post(
  '/register',
  authLimiter,
  validate({ body: registerBodySchema }),
  authController.register
);
router.post('/login', authLimiter, validate({ body: loginBodySchema }), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate({ body: forgotPasswordBodySchema }),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({ body: resetPasswordBodySchema }),
  authController.resetPassword
);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, validate({ body: updateMeBodySchema }), authController.updateMe);

// Isolated Single-Admin Auth (mg_admin_access / mg_admin_refresh)
router.post(
  '/admin/login',
  authLimiter,
  validate({ body: loginBodySchema }),
  authController.adminLogin
);
router.post('/admin/refresh', authController.adminRefresh);
router.post('/admin/logout', authController.adminLogout);
router.get('/admin/me', authenticateAdmin, requireSingleAdmin, authController.getMe);

module.exports = router;
