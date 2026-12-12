// Everything about dates and time slots (Step 3 of the booking flow).
// The functions here receive the list of existing bookings (loaded from the database by the routes).
const config = require('./config');

const DAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ---------- small helpers ----------

// "09:30" -> 570 (minutes since midnight)
function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

// 570 -> "09:30"
function toTime(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// Date object -> "2024-10-28" (local date, Cairo time)
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// "2024-10-28" -> Date object at local midnight (or null if invalid)
function parseDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return null;
  const [y, m, d] = str.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return toDateString(date) === str ? date : null; // rejects 2024-02-31 etc.
}

function todayString() {
  return toDateString(new Date());
}

// ---------- slots ----------

// All slot times of a working day: ["09:00", "09:30", ... "15:30"]
function allSlotTimes() {
  const times = [];
  const close = toMinutes(config.CLOSE_TIME);
  for (let t = toMinutes(config.OPEN_TIME); t + config.SLOT_MINUTES <= close; t += config.SLOT_MINUTES) {
    times.push(toTime(t));
  }
  return times;
}

function isWorkingDay(date) {
  return config.WORKING_DAYS.includes(date.getDay());
}

// Is the date inside [today, today + BOOKING_WINDOW_DAYS) ?
function isInsideBookingWindow(dateStr) {
  const today = todayString();
  const last = new Date();
  last.setDate(last.getDate() + config.BOOKING_WINDOW_DAYS - 1);
  return dateStr >= today && dateStr <= toDateString(last);
}

// How many active bookings already exist for this exact slot
function countBookings(bookings, branchId, serviceId, date, time, ignoreReference) {
  return bookings.filter(
    (b) =>
      b.status === 'confirmed' &&
      b.branchId === branchId &&
      b.serviceId === serviceId &&
      b.date === date &&
      b.time === time &&
      b.reference !== ignoreReference
  ).length;
}

// Returns the slots of one day, each one marked available or not.
// ignoreReference: used when editing a booking so it doesn't block its own slot.
function getSlots(bookings, branchId, serviceId, dateStr, ignoreReference) {
  const date = parseDate(dateStr);
  if (!date || !isWorkingDay(date) || !isInsideBookingWindow(dateStr)) return [];

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isToday = dateStr === todayString();
  const afternoon = toMinutes(config.AFTERNOON_STARTS_AT);

  return allSlotTimes().map((time) => {
    const booked = countBookings(bookings, branchId, serviceId, dateStr, time, ignoreReference);
    const isPast = isToday && toMinutes(time) <= nowMinutes;
    const remaining = Math.max(config.SLOT_CAPACITY - booked, 0);
    return {
      time,
      period: toMinutes(time) < afternoon ? 'morning' : 'afternoon',
      available: !isPast && remaining > 0,
      remaining: isPast ? 0 : remaining,
    };
  });
}

function isSlotAvailable(bookings, branchId, serviceId, dateStr, time, ignoreReference) {
  const slot = getSlots(bookings, branchId, serviceId, dateStr, ignoreReference).find((s) => s.time === time);
  return Boolean(slot && slot.available);
}

// The list of days shown in the date picker
function getDates(bookings, branchId, serviceId) {
  const days = [];
  for (let i = 0; i < config.BOOKING_WINDOW_DAYS; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const dateStr = toDateString(date);
    const working = isWorkingDay(date);
    const freeSlots = working ? getSlots(bookings, branchId, serviceId, dateStr).filter((s) => s.available).length : 0;

    days.push({
      date: dateStr,
      day: date.getDate(),
      dayNameAr: DAY_NAMES_AR[date.getDay()],
      dayNameEn: DAY_NAMES_EN[date.getDay()],
      isWorkingDay: working,
      available: freeSlots > 0,
      freeSlots,
    });
  }
  return days;
}

module.exports = { getDates, getSlots, isSlotAvailable, parseDate, DAY_NAMES_AR, DAY_NAMES_EN };
