// Step 4 (customer info + confirm), success ticket, "my appointments", edit & cancel
const express = require('express');
const QRCode = require('qrcode');
const { branches } = require('../data/branches');
const { services } = require('../data/services');
const { bookings, save } = require('../db');
const schedule = require('../schedule');

const router = express.Router();

const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// ---------- helpers ----------

// Accepts "010 1234 5678", "+20 10 1234 5678", "01012345678" -> "01012345678"
function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('20') && digits.length === 12) digits = '0' + digits.slice(2);
  return digits;
}

// Egyptian mobile numbers: 010 / 011 / 012 / 015 + 8 digits
function isValidPhone(phone) {
  return /^01[0125]\d{8}$/.test(phone);
}

// Unique reference like "NBE-84920"
function generateReference() {
  let ref;
  do {
    ref = 'NBE-' + Math.floor(10000 + Math.random() * 90000);
  } while (bookings.some((b) => b.reference === ref));
  return ref;
}

// "2024-10-28" + "10:00" -> "الإثنين، 28 أكتوبر 2024 - 10:00 صباحاً"
function arabicDateLabel(dateStr, time) {
  const date = schedule.parseDate(dateStr);
  let [h, m] = time.split(':').map(Number);
  const suffix = h < 12 ? 'صباحاً' : 'مساءً';
  h = h % 12 || 12;
  const time12 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return `${schedule.DAY_NAMES_AR[date.getDay()]}، ${date.getDate()} ${MONTHS_AR[date.getMonth()]} ${date.getFullYear()} - ${time12} ${suffix}`;
}

function isUpcoming(booking) {
  const now = new Date();
  const nowStr = `${now.toLocaleDateString('en-CA')} ${now.toTimeString().slice(0, 5)}`; // "YYYY-MM-DD HH:MM"
  return `${booking.date} ${booking.time}` >= nowStr;
}

// What the API sends back: the booking + full branch & service details
function formatBooking(b) {
  return {
    ...b,
    branch: branches.find((br) => br.id === b.branchId),
    service: services.find((s) => s.id === b.serviceId),
    dateLabelAr: arabicDateLabel(b.date, b.time),
    isUpcoming: isUpcoming(b),
    qrCodeUrl: `/api/bookings/${b.reference}/qr`,
  };
}

// Checks every field of a booking. Returns { error } or { data }.
// ignoreReference is used when editing, so the booking doesn't conflict with itself.
function validateBooking(input, ignoreReference) {
  const branchId = Number(input.branchId);
  const { serviceId, date, time } = input;
  const fullName = String(input.fullName || '').trim();
  const phone = normalizePhone(input.phone);
  const nationalId = input.nationalId ? String(input.nationalId).replace(/\s/g, '') : null;

  if (!branches.some((b) => b.id === branchId)) return { error: 'Invalid branchId' };
  if (!services.some((s) => s.id === serviceId)) return { error: 'Invalid serviceId' };
  if (!schedule.parseDate(date)) return { error: 'date must be in YYYY-MM-DD format' };
  if (!/^\d{2}:\d{2}$/.test(time || '')) return { error: 'time must be in HH:MM format' };
  if (fullName.length < 3) return { error: 'fullName is required (at least 3 characters)' };
  if (!isValidPhone(phone)) return { error: 'phone must be a valid Egyptian mobile number, e.g. 01012345678' };
  if (nationalId && !/^\d{14}$/.test(nationalId)) return { error: 'nationalId must be exactly 14 digits' };

  if (!schedule.isSlotAvailable(branchId, serviceId, date, time, ignoreReference)) {
    return { status: 409, error: 'This time slot is not available, please choose another one' };
  }

  const sameDay = bookings.find(
    (b) => b.status === 'confirmed' && b.phone === phone && b.date === date && b.reference !== ignoreReference
  );
  if (sameDay) {
    return { status: 409, error: `This phone number already has a booking on ${date} (${sameDay.reference})` };
  }

  return {
    data: { branchId, serviceId, date, time, fullName, phone, nationalId, sendSms: input.sendSms !== false },
  };
}

// Fake SMS: in a real app this would call an SMS provider
function sendSms(booking, message) {
  if (!booking.sendSms) return;
  console.log(`📱 SMS to ${booking.phone}: ${message}`);
}

function findBooking(req, res) {
  const booking = bookings.find((b) => b.reference === req.params.reference.toUpperCase());
  if (!booking) res.status(404).json({ error: 'Booking not found' });
  return booking;
}

// ---------- routes ----------

// POST /api/bookings  -> "تأكيد الحجز النهائي" button
router.post('/bookings', (req, res) => {
  const { error, status, data } = validateBooking(req.body || {});
  if (error) return res.status(status || 400).json({ error });

  const booking = {
    reference: generateReference(),
    ...data,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  bookings.push(booking);
  save();

  const result = formatBooking(booking);
  sendSms(booking, `تم تأكيد حجزك رقم ${booking.reference} في ${result.branch.nameAr} يوم ${result.dateLabelAr}`);
  res.status(201).json(result);
});

// GET /api/bookings?phone=01012345678&upcoming=true  -> "مواعيدي" (my appointments) screen
router.get('/bookings', (req, res) => {
  const phone = normalizePhone(req.query.phone);
  if (!isValidPhone(phone)) {
    return res.status(400).json({ error: 'A valid phone query parameter is required' });
  }

  let result = bookings.filter((b) => b.phone === phone);
  if (req.query.upcoming === 'true') {
    result = result.filter((b) => b.status === 'confirmed' && isUpcoming(b));
  }
  result.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  res.json(result.map(formatBooking));
});

// GET /api/bookings/NBE-84920  -> booking details / success ticket
router.get('/bookings/:reference', (req, res) => {
  const booking = findBooking(req, res);
  if (booking) res.json(formatBooking(booking));
});

// GET /api/bookings/NBE-84920/qr  -> QR code PNG image (use it directly in <img src="...">)
router.get('/bookings/:reference/qr', async (req, res) => {
  const booking = findBooking(req, res);
  if (!booking) return;

  const png = await QRCode.toBuffer(booking.reference, { width: 300, margin: 1 });
  res.type('png').send(png);
});

// PATCH /api/bookings/NBE-84920  -> "تعديل بيانات الحجز أو الموعد"
// Send only the fields you want to change, e.g. { "date": "2024-10-29", "time": "11:00" }
router.patch('/bookings/:reference', (req, res) => {
  const booking = findBooking(req, res);
  if (!booking) return;
  if (booking.status !== 'confirmed') return res.status(400).json({ error: 'Cancelled bookings cannot be edited' });
  if (!isUpcoming(booking)) return res.status(400).json({ error: 'Past bookings cannot be edited' });

  const { error, status, data } = validateBooking({ ...booking, ...req.body }, booking.reference);
  if (error) return res.status(status || 400).json({ error });

  Object.assign(booking, data, { updatedAt: new Date().toISOString() });
  save();

  const result = formatBooking(booking);
  sendSms(booking, `تم تعديل حجزك رقم ${booking.reference}، الموعد الجديد: ${result.dateLabelAr}`);
  res.json(result);
});

// PATCH /api/bookings/NBE-84920/cancel  -> cancel the appointment
router.patch('/bookings/:reference/cancel', (req, res) => {
  const booking = findBooking(req, res);
  if (!booking) return;
  if (booking.status === 'cancelled') return res.status(400).json({ error: 'Booking is already cancelled' });
  if (!isUpcoming(booking)) return res.status(400).json({ error: 'Past bookings cannot be cancelled' });

  booking.status = 'cancelled';
  booking.updatedAt = new Date().toISOString();
  save();

  sendSms(booking, `تم إلغاء حجزك رقم ${booking.reference}`);
  res.json(formatBooking(booking));
});

module.exports = router;
