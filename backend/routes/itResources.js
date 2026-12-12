const express = require('express');
const router = express.Router();
const itResourcesController = require('../Controllers/itResourcesController');
const { requireRole } = require('../Middleware/requireRole');

// Uses the roles defined in policies.json under '/it-resources'
router.get('/', itResourcesController.getITResources);
router.get('/:id', itResourcesController.getITResourceById);
router.get('/:id/credentials', requireRole('managing_director', 'construction_accountant', 'construction_coordinator'), itResourcesController.getITResourceCredentials);
router.post('/', itResourcesController.createITResource);
router.put('/:id', itResourcesController.updateITResource);
router.delete('/:id', itResourcesController.deleteITResource);

module.exports = router;
