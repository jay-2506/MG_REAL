const { z } = require('zod');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const FULL_NAME_REGEX = /^[A-Za-z][A-Za-z\s'.-]{1,98}[A-Za-z.]$/;
const INDIAN_PHONE_REGEX = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const LOGIN_PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*[\d\W])\S{6,64}$/;
const SIGNUP_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,64}$/;

const registerBodySchema = z.object({
  fullName: z
    .string()
    .trim()
    .regex(FULL_NAME_REGEX, 'Valid full name (letters and spaces, 2–100 characters) required.'),
  email: z.string().trim().regex(EMAIL_REGEX, 'Valid email address required.'),
  phone: z.string().trim().regex(INDIAN_PHONE_REGEX, 'Valid +91 Indian mobile number required.'),
  password: z
    .string()
    .regex(
      SIGNUP_PASSWORD_REGEX,
      'Password must be 8–64 characters with uppercase, lowercase, digit, special character, and no spaces.'
    ),
  privacyConsent: z.literal(true),
  marketingConsent: z.boolean().optional().default(false),
});

const loginBodySchema = z.object({
  email: z.string().trim().regex(EMAIL_REGEX, 'Valid email address required.'),
  password: z
    .string()
    .regex(
      LOGIN_PASSWORD_REGEX,
      'Password must be 6–64 characters without spaces and include letters and numbers or symbols.'
    ),
});

const forgotPasswordBodySchema = z.object({
  email: z.string().trim().regex(EMAIL_REGEX, 'Valid email address required.'),
});

const resetPasswordBodySchema = z.object({
  token: z.string().min(20),
  password: z
    .string()
    .regex(
      SIGNUP_PASSWORD_REGEX,
      'Password must be 8–64 characters with uppercase, lowercase, digit, special character, and no spaces.'
    ),
});

const updateMeBodySchema = z.object({
  fullName: z.string().trim().regex(FULL_NAME_REGEX).optional(),
  phone: z.string().trim().regex(INDIAN_PHONE_REGEX).optional(),
  preferredLocalities: z.array(z.string().trim().max(80)).max(15).optional(),
  marketingConsent: z.boolean().optional(),
});

module.exports = {
  EMAIL_REGEX,
  FULL_NAME_REGEX,
  INDIAN_PHONE_REGEX,
  LOGIN_PASSWORD_REGEX,
  SIGNUP_PASSWORD_REGEX,
  registerBodySchema,
  loginBodySchema,
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  updateMeBodySchema,
};
