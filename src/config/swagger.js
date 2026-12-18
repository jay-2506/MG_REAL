const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'MG REALTY API',
    version: '1.0.0',
    description:
      'REST API for MG REALTY — Luxury Real Estate Brokerage & Advisory Platform (Ahmedabad, Gujarat).',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Version 1 API',
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'mg_access',
      },
      csrfHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
      },
    },
    schemas: {
      ApiEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'object', nullable: true },
          requestId: { type: 'string', nullable: true },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'API & database readiness check',
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate user or single admin and issue HttpOnly cookies',
        responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        security: [{ cookieAuth: [] }],
        summary: 'Get authenticated user profile',
        responses: { 200: { description: 'User profile' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke session and clear cookies',
        responses: { 200: { description: 'Logged out' } },
      },
    },
    '/properties': {
      get: {
        tags: ['Properties'],
        summary: 'List published properties with filters, sort, and pagination',
        responses: { 200: { description: 'Paginated property listings' } },
      },
      post: {
        tags: ['Properties', 'Admin'],
        security: [{ cookieAuth: [], csrfHeader: [] }],
        summary: 'Create a property with price and image links (Single Admin only)',
        responses: { 201: { description: 'Property created' }, 403: { description: 'Single admin only' } },
      },
    },
    '/properties/{id}/images': {
      post: {
        tags: ['Properties', 'Admin'],
        security: [{ cookieAuth: [], csrfHeader: [] }],
        summary: 'Upload JPG/PNG/WebP photos or add external image links (Single Admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Property images updated' } },
      },
    },
    '/admin/dashboard': {
      get: {
        tags: ['Admin'],
        security: [{ cookieAuth: [] }],
        summary: 'Fetch admin dashboard metrics & recent audit logs (Single Admin only)',
        responses: { 200: { description: 'Dashboard metrics' }, 403: { description: 'Single admin only' } },
      },
    },
    '/enquiries': {
      post: {
        tags: ['Enquiries'],
        summary: 'Submit property or advisory enquiry',
        responses: { 201: { description: 'Enquiry recorded' } },
      },
      get: {
        tags: ['Enquiries'],
        security: [{ cookieAuth: [] }],
        summary: 'Fetch scoped enquiries (own for customer, all for single admin)',
        responses: { 200: { description: 'Enquiries list' } },
      },
    },
    '/admin/leads': {
      get: {
        tags: ['Admin', 'Enquiries'],
        security: [{ cookieAuth: [] }],
        summary: 'List all client enquiries for admin CRM (Single Admin only)',
        responses: { 200: { description: 'All enquiries' } },
      },
    },
    '/admin/leads/{id}/reply': {
      post: {
        tags: ['Admin', 'Enquiries'],
        security: [{ cookieAuth: [], csrfHeader: [] }],
        summary: 'Send outreach email to client and log CRM activity (Single Admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Outreach sent/logged' } },
      },
    },
    '/public/categories': {
      get: {
        tags: ['Public'],
        summary: 'List active property categories',
        responses: { 200: { description: 'Active residential and commercial categories' } },
      },
    },
    '/public/testimonials': {
      get: {
        tags: ['Public'],
        summary: 'List only admin-approved and published testimonials',
        responses: { 200: { description: 'Approved testimonials list' } },
      },
    },
    '/public/data-requests': {
      post: {
        tags: ['Public', 'DPDP Compliance'],
        summary: 'Submit DPDP Act data correction, access, or deletion request',
        responses: { 201: { description: 'Request logged in audit trail' } },
      },
    },
  },
};

module.exports = swaggerSpec;
