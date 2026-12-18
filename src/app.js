const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const { env } = require('./config/env');
const { corsOptions } = require('./config/cors');
const { configureCloudinary } = require('./config/cloudinary');
const swaggerSpec = require('./config/swagger');

const requestId = require('./middlewares/requestId');
const securityHeaders = require('./middlewares/securityHeaders');
const { globalLimiter } = require('./middlewares/rateLimiters');
const { sanitizeRequest } = require('./middlewares/sanitizeRequest');
const { verifyCsrf } = require('./middlewares/csrfProtection');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const trustedProxyClientIp = require('./middlewares/trustedProxyClientIp');
const v1Routes = require('./routes/v1');
const seoRoutes = require('./routes/seoRoutes');

configureCloudinary();

const app = express();

// Trust first proxy when deployed behind reverse proxy / load balancer
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(requestId);
app.use(trustedProxyClientIp);
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(globalLimiter);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.LOG_LEVEL));
}

app.use(sanitizeRequest);
app.use(verifyCsrf);

// Static serving for local development uploads when Cloudinary is not configured
if (env.NODE_ENV !== 'production') {
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'), {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );
}

// Versioned REST API & public SEO endpoints
app.use('/api/v1', v1Routes);
app.use('/', seoRoutes);

// OpenAPI / Swagger UI (disabled in production unless explicitly enabled)
if (env.ENABLE_SWAGGER && env.NODE_ENV !== 'production') {
  app.use(
    '/api/v1/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'MG REALTY API Documentation',
    })
  );
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
