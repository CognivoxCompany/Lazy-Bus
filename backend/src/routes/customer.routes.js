const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const authCtrl = require('../controllers/customer/auth.controller');
const profileCtrl = require('../controllers/admin/profile.controller');
const pv = require('../validators/profile.validator');

const router = express.Router();

router.use(protect, authorize('customer'));
router.get('/dashboard-access', authCtrl.dashboardAccess);

// Own profile (same rules as the admin profile: name only here; photo/email/phone come later)
router.get('/profile', profileCtrl.getProfile);
router.patch('/profile', validate(pv.updateProfileSchema), profileCtrl.updateProfile);

module.exports = router;
