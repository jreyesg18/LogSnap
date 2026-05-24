const express        = require('express');
const router         = express.Router();
const { requireAuth } = require('../middleware/auth');
const dashboard      = require('../controllers/dashboardController');

// All dashboard routes require authentication
router.use(requireAuth);

// ── Products ────────────────────────────────────────────────────────────────
router.get('/',                           dashboard.showDashboard);
router.post('/products',                  dashboard.createProduct);
router.post('/products/:id/update',       dashboard.updateProduct);
router.post('/products/:id/delete',       dashboard.deleteProduct);
router.get('/products/:id',               dashboard.showProduct);

// ── Changelog Entries ────────────────────────────────────────────────────────
router.get('/products/:id/entries/new',             dashboard.showNewEntry);
router.post('/products/:id/entries',                dashboard.createEntry);
router.get('/products/:id/entries/:entryId/edit',   dashboard.showEditEntry);
router.post('/products/:id/entries/:entryId/update', dashboard.updateEntry);
router.post('/products/:id/entries/:entryId/delete', dashboard.deleteEntry);

module.exports = router;
