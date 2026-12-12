const express = require('express');
const router = express.Router();
const controller = require('../Controllers/dataSyncController');
const { requireRole } = require('../Middleware/requireRole');

router.post('/trigger', controller.triggerSync);
router.get('/history', controller.getHistory);
router.get('/status', controller.getStatus);
router.get('/download/:id', requireRole('managing_director', 'construction_accountant', 'construction_coordinator'), controller.downloadSync);

module.exports = router;
