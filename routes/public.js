const express = require('express');
const router  = express.Router();
const pub     = require('../controllers/publicController');

// Public changelog viewer
router.get('/:slug',              pub.showChangelog);
router.post('/:slug/subscribe',   pub.subscribe);
router.get('/:slug/unsubscribe',  pub.unsubscribe);

module.exports = router;
