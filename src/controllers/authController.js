const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const HTTP_STATUS = require('../constants/httpStatus');
const { env } = require('../config/env');
const authService = require('../services/authService');
const {
  signAccessToken,
  createRefreshSession,
  setAuthCookies,
  clearAuthCookies,
} = require('../services/tokenService');
const { sendEmail } = require('../services/emailService');
const resetPasswordTemplate = require('../templates/emails/resetPassword');

const register = asyncHandler(async (req, res) => {
  const user = await authService.registerCustomer(req.body);
  const accessToken = signAccessToken(user, 'web');
  const refreshSession = await createRefreshSession({
    user,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, {
    accessToken,
    refreshToken: refreshSession.rawRefreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
    scope: 'web',
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.CREATED,
    message: 'Account registered successfully',
    data: { user: user.toSafeJSON() },
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshSession } = await authService.loginUser({
    email: req.body.email,
    password: req.body.password,
    scope: 'web',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, {
    accessToken,
    refreshToken: refreshSession.rawRefreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
    scope: 'web',
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Signed in successfully',
    data: { user: user.toSafeJSON() },
  });
});

const adminLogin = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshSession } = await authService.loginUser({
    email: req.body.email,
    password: req.body.password,
    scope: 'admin',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, {
    accessToken,
    refreshToken: refreshSession.rawRefreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
    scope: 'admin',
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Administrator signed in successfully',
    data: { user: user.toSafeJSON() },
  });
});

const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.mg_refresh;
  const { user, accessToken, refreshSession } = await authService.rotateRefreshToken({
    rawRefreshToken,
    scope: 'web',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, {
    accessToken,
    refreshToken: refreshSession.rawRefreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
    scope: 'web',
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Session refreshed',
    data: { user: user.toSafeJSON() },
  });
});

const adminRefresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.mg_admin_refresh;
  const { user, accessToken, refreshSession } = await authService.rotateRefreshToken({
    rawRefreshToken,
    scope: 'admin',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  setAuthCookies(res, {
    accessToken,
    refreshToken: refreshSession.rawRefreshToken,
    refreshExpiresAt: refreshSession.expiresAt,
    scope: 'admin',
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin session refreshed',
    data: { user: user.toSafeJSON() },
  });
});

const logout = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.cookies?.mg_refresh);
  clearAuthCookies(res, 'web');

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Signed out successfully',
  });
});

const adminLogout = asyncHandler(async (req, res) => {
  await authService.revokeSession(req.cookies?.mg_admin_refresh);
  clearAuthCookies(res, 'admin');

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Admin signed out successfully',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.generatePasswordResetToken(req.body.email);
  if (result) {
    const resetUrl = `${env.APP_URL}/reset-password?token=${result.rawToken}`;
    const mail = resetPasswordTemplate({
      fullName: result.user.fullName,
      resetUrl,
      expiresMinutes: 15,
    });
    await sendEmail({ to: result.user.email, ...mail });
  }

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'If an account matches that email, a password reset link has been dispatched.',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken({
    rawToken: req.body.token,
    newPassword: req.body.password,
  });

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Password updated successfully. Please sign in.',
  });
});

const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile retrieved',
    data: { user: req.user.toSafeJSON() },
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['fullName', 'phone', 'preferredLocalities', 'marketingConsent'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
      if (field === 'marketingConsent') {
        req.user.marketingConsentUpdatedAt = new Date();
      }
    }
  }
  await req.user.save();

  return ApiResponse.send(res, {
    statusCode: HTTP_STATUS.OK,
    message: 'Profile updated',
    data: { user: req.user.toSafeJSON() },
  });
});

module.exports = {
  register,
  login,
  adminLogin,
  refresh,
  adminRefresh,
  logout,
  adminLogout,
  forgotPassword,
  resetPassword,
  getMe,
  updateMe,
};
