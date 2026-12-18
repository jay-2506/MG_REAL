const express = require('express');
const publicController = require('../../controllers/publicController');
const publicRoutes = require('./publicRoutes');
const authRoutes = require('./authRoutes');
const propertyRoutes = require('./propertyRoutes');
const enquiryRoutes = require('./enquiryRoutes');
const siteVisitRoutes = require('./siteVisitRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.get('/health', publicController.getHealth);
router.use('/public', publicRoutes);
router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/enquiries', enquiryRoutes);
router.use('/site-visits', siteVisitRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
