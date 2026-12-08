// All the "business rules" of the bank in one place, easy to change.
module.exports = {
  PORT: process.env.PORT || 3000,

  // Branches work Sunday (0) to Thursday (4). Friday & Saturday are weekend in Egypt.
  WORKING_DAYS: [0, 1, 2, 3, 4],

  // Working hours and slot length (in minutes)
  OPEN_TIME: '09:00',
  CLOSE_TIME: '16:00',
  SLOT_MINUTES: 30,
  AFTERNOON_STARTS_AT: '13:00', // slots before this are "morning", after are "afternoon"

  // How many customers can book the same slot, for the same service, in the same branch
  SLOT_CAPACITY: 2,

  // How many days ahead a customer can book
  BOOKING_WINDOW_DAYS: 14,
};
