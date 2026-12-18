const { z } = require('zod');

const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;

const dataRequestBodySchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(indianPhoneRegex, 'Valid +91 Indian mobile number required'),
  requestType: z.enum(['correction', 'deletion', 'access_summary', 'consent_withdrawal']),
  details: z.string().trim().min(15).max(1500),
  website: z.string().max(0).optional(), // Anti-spam honeypot
});

module.exports = { dataRequestBodySchema };
