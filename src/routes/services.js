// Step 2 (choose service)
const express = require('express');
const { services } = require('../data/services');

const router = express.Router();

// GET /api/services
router.get('/services', (req, res) => {
  res.json(services);
});

// GET /api/services/:id
router.get('/services/:id', (req, res) => {
  const service = services.find((s) => s.id === req.params.id);
  if (!service) return res.status(404).json({ error: 'Service not found' });
  res.json(service);
});

module.exports = router;
