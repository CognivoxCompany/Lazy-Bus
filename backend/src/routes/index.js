const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const adminRoutes = require('./admin.routes');
const customerRoutes = require('./customer.routes');
const publicRoutes = require('./public.routes');
const settingsCtrl = require('../controllers/admin/settings.controller');
const contentCtrl = require('../controllers/admin/content.controller');

const router = express.Router();

router.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    success: dbUp,
    message: dbUp ? 'OK' : 'Database unavailable',
    data: { status: dbUp ? 'up' : 'degraded', database: dbUp ? 'connected' : 'disconnected', uptime: Math.round(process.uptime()) },
  });
});

router.get('/settings/public', settingsCtrl.getPublicSettings);
router.get('/content/public', contentCtrl.publicContent);
router.get('/content/pages/:slug', contentCtrl.publicPage);
router.use('/public', publicRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/customer', customerRoutes);

module.exports = router;
