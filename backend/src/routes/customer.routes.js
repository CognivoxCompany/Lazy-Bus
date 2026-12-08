const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const authCtrl = require('../controllers/customer/auth.controller');

const router = express.Router();

router.use(protect, authorize('customer'));
router.get('/dashboard-access', authCtrl.dashboardAccess);

module.exports = router;
