// Step 1 (choose branch) + Step 3 (choose date & time)
const express = require('express');
const { regions, branches } = require('../data/branches');
const { services } = require('../data/services');
const schedule = require('../schedule');
const db = require('../db');

const router = express.Router();

// Distance in km between two GPS points (Haversine formula)
function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Finds the branch from :id, or sends 404
function findBranch(req, res) {
  const branch = branches.find((b) => b.id === Number(req.params.id));
  if (!branch) res.status(404).json({ error: 'Branch not found' });
  return branch;
}

// GET /api/regions  -> tabs on top of the branch screen
router.get('/regions', (req, res) => {
  res.json(regions);
});

// GET /api/branches?region=greater-cairo&search=نصر
router.get('/branches', (req, res) => {
  const { region, search } = req.query;
  let result = branches;

  if (region) result = result.filter((b) => b.regionId === region);
  if (search) {
    const q = search.trim().toLowerCase();
    result = result.filter((b) =>
      [b.nameAr, b.nameEn, b.areaAr, b.addressAr].some((field) => field.toLowerCase().includes(q))
    );
  }
  res.json(result);
});

// GET /api/branches/nearest?lat=30.05&lng=31.24  -> "nearest branch to you" card on home screen
router.get('/branches/nearest', (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!req.query.lat || !req.query.lng || Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng query parameters are required numbers' });
  }

  const withDistance = branches
    .map((b) => ({ ...b, distanceKm: Number(distanceKm(lat, lng, b.lat, b.lng).toFixed(1)) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  res.json(withDistance[0]);
});

// GET /api/branches/:id
router.get('/branches/:id', (req, res) => {
  const branch = findBranch(req, res);
  if (branch) res.json(branch);
});

// GET /api/branches/:id/dates?serviceId=customer-service  -> the days row
router.get('/branches/:id/dates', async (req, res) => {
  const branch = findBranch(req, res);
  if (!branch) return;

  const { serviceId } = req.query;
  if (!services.some((s) => s.id === serviceId)) {
    return res.status(400).json({ error: 'A valid serviceId query parameter is required' });
  }
  const bookings = await db.getAll();
  res.json(schedule.getDates(bookings, branch.id, serviceId));
});

// GET /api/branches/:id/slots?serviceId=customer-service&date=2024-10-28  -> the time slots
router.get('/branches/:id/slots', async (req, res) => {
  const branch = findBranch(req, res);
  if (!branch) return;

  const { serviceId, date } = req.query;
  if (!services.some((s) => s.id === serviceId)) {
    return res.status(400).json({ error: 'A valid serviceId query parameter is required' });
  }
  if (!schedule.parseDate(date)) {
    return res.status(400).json({ error: 'date query parameter must be in YYYY-MM-DD format' });
  }

  const bookings = await db.getAll();
  const slots = schedule.getSlots(bookings, branch.id, serviceId, date);
  res.json({
    date,
    morning: slots.filter((s) => s.period === 'morning'),
    afternoon: slots.filter((s) => s.period === 'afternoon'),
  });
});

module.exports = router;
