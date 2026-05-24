const express = require('express');
const router  = require('express').Router();
const api     = require('../controllers/apiController');

// CORS — widget.js is embedded on 3rd-party sites
router.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  next();
});

// Widget data endpoint
router.get('/widget/:slug', api.getWidgetData);

module.exports = router;
