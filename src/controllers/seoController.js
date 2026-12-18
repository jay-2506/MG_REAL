const Property = require('../models/Property');
const { env } = require('../config/env');

const STATIC_PUBLIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/properties', changefreq: 'daily', priority: '0.9' },
  { path: '/residential', changefreq: 'weekly', priority: '0.8' },
  { path: '/commercial', changefreq: 'weekly', priority: '0.8' },
  { path: '/services', changefreq: 'monthly', priority: '0.7' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/cookie-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/disclaimer', changefreq: 'yearly', priority: '0.3' },
  { path: '/data-request', changefreq: 'yearly', priority: '0.3' },
];

function getBaseUrl() {
  return (env.APP_URL || env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '');
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getRobotsTxt(_req, res) {
  const baseUrl = getBaseUrl();
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /console',
    'Disallow: /account',
    'Disallow: /api',
    'Disallow: /login',
    'Disallow: /register',
    'Disallow: /forgot-password',
    'Disallow: /reset-password',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(body);
}

async function getSitemapXml(_req, res) {
  const baseUrl = getBaseUrl();
  let propertyEntries = [];

  try {
    const properties = await Property.find({
      isArchived: false,
      listingStatus: 'published',
    })
      .select('slug updatedAt')
      .sort({ updatedAt: -1 })
      .limit(1000)
      .lean();

    propertyEntries = properties
      .filter((item) => item && item.slug)
      .map((item) => ({
        path: `/properties/${encodeURIComponent(item.slug)}`,
        lastmod: item.updatedAt ? new Date(item.updatedAt).toISOString() : null,
        changefreq: 'weekly',
        priority: '0.8',
      }));
  } catch {
    propertyEntries = [];
  }

  const allUrls = [...STATIC_PUBLIC_ROUTES, ...propertyEntries];
  const xmlItems = allUrls
    .map((entry) => {
      const loc = escapeXml(`${baseUrl}${entry.path}`);
      const lastmodTag = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${loc}</loc>${lastmodTag}\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlItems}\n</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(xml);
}

module.exports = { getRobotsTxt, getSitemapXml };
