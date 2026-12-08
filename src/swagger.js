// OpenAPI (Swagger) documentation of the API. Shown at http://localhost:3000/api-docs
const config = require('./config');

// Reusable query/path parameters
const params = {
  branchId: { name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } },
  serviceId: { name: 'serviceId', in: 'query', required: true, schema: { type: 'string', example: 'customer-service' } },
  reference: { name: 'reference', in: 'path', required: true, schema: { type: 'string', example: 'NBE-84920' } },
};

// Reusable responses
const error = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});
const json = (description, schema) => ({ description, content: { 'application/json': { schema } } });
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const list = (name) => ({ type: 'array', items: ref(name) });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Bank Appointment Booking API',
    version: '1.0.0',
    description:
      'Backend for booking an appointment at a bank branch.\n\n' +
      '**Booking flow:** choose branch → choose service → choose date & time → enter customer info & confirm.\n\n' +
      'SMS messages are simulated (printed in the server console).',
  },
  servers: [{ url: '/api', description: 'This server' }], // relative: works locally and when deployed
  tags: [
    { name: 'Branches', description: 'Step 1: choose a branch' },
    { name: 'Services', description: 'Step 2: choose a service' },
    { name: 'Schedule', description: 'Step 3: choose a date & time' },
    { name: 'Bookings', description: 'Step 4: confirm, then view, edit or cancel bookings' },
  ],

  paths: {
    // ---------- Branches ----------
    '/regions': {
      get: {
        tags: ['Branches'],
        summary: 'List regions (tabs on the branch screen)',
        responses: { 200: json('Regions', list('Region')) },
      },
    },
    '/branches': {
      get: {
        tags: ['Branches'],
        summary: 'List branches, optionally filtered by region or search text',
        parameters: [
          { name: 'region', in: 'query', schema: { type: 'string', example: 'greater-cairo' } },
          { name: 'search', in: 'query', description: 'Search in name, area or address', schema: { type: 'string', example: 'نصر' } },
        ],
        responses: { 200: json('Branches', list('Branch')) },
      },
    },
    '/branches/nearest': {
      get: {
        tags: ['Branches'],
        summary: 'Nearest branch to the user (home screen card)',
        parameters: [
          { name: 'lat', in: 'query', required: true, schema: { type: 'number', example: 30.05 } },
          { name: 'lng', in: 'query', required: true, schema: { type: 'number', example: 31.24 } },
        ],
        responses: {
          200: json('Nearest branch', {
            allOf: [ref('Branch'), { type: 'object', properties: { distanceKm: { type: 'number', example: 0.7 } } }],
          }),
          400: error('lat / lng missing or invalid'),
        },
      },
    },
    '/branches/{id}': {
      get: {
        tags: ['Branches'],
        summary: 'Get one branch',
        parameters: [params.branchId],
        responses: { 200: json('Branch', ref('Branch')), 404: error('Branch not found') },
      },
    },

    // ---------- Services ----------
    '/services': {
      get: {
        tags: ['Services'],
        summary: 'List banking services',
        responses: { 200: json('Services', list('Service')) },
      },
    },
    '/services/{id}': {
      get: {
        tags: ['Services'],
        summary: 'Get one service',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'customer-service' } }],
        responses: { 200: json('Service', ref('Service')), 404: error('Service not found') },
      },
    },

    // ---------- Schedule ----------
    '/branches/{id}/dates': {
      get: {
        tags: ['Schedule'],
        summary: `Days that can be booked (next ${config.BOOKING_WINDOW_DAYS} days)`,
        parameters: [params.branchId, params.serviceId],
        responses: {
          200: json('Days', list('Day')),
          400: error('Invalid serviceId'),
          404: error('Branch not found'),
        },
      },
    },
    '/branches/{id}/slots': {
      get: {
        tags: ['Schedule'],
        summary: 'Time slots of one day, split into morning and afternoon',
        parameters: [
          params.branchId,
          params.serviceId,
          { name: 'date', in: 'query', required: true, schema: { type: 'string', format: 'date', example: '2026-12-14' } },
        ],
        responses: {
          200: json('Slots', {
            type: 'object',
            properties: {
              date: { type: 'string', example: '2026-12-14' },
              morning: list('Slot'),
              afternoon: list('Slot'),
            },
          }),
          400: error('Invalid serviceId or date'),
          404: error('Branch not found'),
        },
      },
    },

    // ---------- Bookings ----------
    '/bookings': {
      post: {
        tags: ['Bookings'],
        summary: 'Create a booking (final confirm button)',
        requestBody: { required: true, content: { 'application/json': { schema: ref('NewBooking') } } },
        responses: {
          201: json('Booking created', ref('Booking')),
          400: error('Invalid data'),
          409: error('Slot is full, or this phone already has a booking that day'),
        },
      },
      get: {
        tags: ['Bookings'],
        summary: 'Bookings of a phone number ("my appointments")',
        parameters: [
          { name: 'phone', in: 'query', required: true, schema: { type: 'string', example: '01012345678' } },
          { name: 'upcoming', in: 'query', description: 'Only upcoming, not cancelled bookings', schema: { type: 'boolean' } },
        ],
        responses: { 200: json('Bookings', list('Booking')), 400: error('Invalid phone') },
      },
    },
    '/bookings/{reference}': {
      get: {
        tags: ['Bookings'],
        summary: 'Get booking details (success ticket)',
        parameters: [params.reference],
        responses: { 200: json('Booking', ref('Booking')), 404: error('Booking not found') },
      },
      patch: {
        tags: ['Bookings'],
        summary: 'Edit a booking (send only the fields you want to change)',
        parameters: [params.reference],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('UpdateBooking'),
              example: { date: '2026-12-15', time: '11:30' },
            },
          },
        },
        responses: {
          200: json('Updated booking', ref('Booking')),
          400: error('Invalid data, or booking is cancelled / in the past'),
          404: error('Booking not found'),
          409: error('Slot is full, or this phone already has a booking that day'),
        },
      },
    },
    '/bookings/{reference}/qr': {
      get: {
        tags: ['Bookings'],
        summary: 'QR code image of the booking',
        parameters: [params.reference],
        responses: {
          200: { description: 'PNG image', content: { 'image/png': { schema: { type: 'string', format: 'binary' } } } },
          404: error('Booking not found'),
        },
      },
    },
    '/bookings/{reference}/cancel': {
      patch: {
        tags: ['Bookings'],
        summary: 'Cancel a booking',
        parameters: [params.reference],
        responses: {
          200: json('Cancelled booking', ref('Booking')),
          400: error('Already cancelled or in the past'),
          404: error('Booking not found'),
        },
      },
    },
  },

  components: {
    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Booking not found' } },
      },
      Region: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'greater-cairo' },
          nameAr: { type: 'string', example: 'القاهرة الكبرى' },
          nameEn: { type: 'string', example: 'Greater Cairo' },
        },
      },
      Branch: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          regionId: { type: 'string', example: 'greater-cairo' },
          nameAr: { type: 'string', example: 'فرع القاهرة الرئيسي' },
          nameEn: { type: 'string', example: 'Cairo Main Branch' },
          areaAr: { type: 'string', example: 'وسط البلد' },
          addressAr: { type: 'string', example: '24 شارع شريف، وسط البلد، القاهرة' },
          lat: { type: 'number', example: 30.0478 },
          lng: { type: 'number', example: 31.2421 },
          isMain: { type: 'boolean', example: true },
        },
      },
      Service: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'customer-service' },
          nameAr: { type: 'string', example: 'خدمة العملاء وفتح الحسابات' },
          nameEn: { type: 'string', example: 'Customer Service & Account Opening' },
          descriptionAr: { type: 'string' },
          averageMinutes: { type: 'integer', example: 15 },
          isVip: { type: 'boolean', example: false },
        },
      },
      Day: {
        type: 'object',
        properties: {
          date: { type: 'string', example: '2026-12-14' },
          day: { type: 'integer', example: 14 },
          dayNameAr: { type: 'string', example: 'الإثنين' },
          dayNameEn: { type: 'string', example: 'Monday' },
          isWorkingDay: { type: 'boolean', example: true },
          available: { type: 'boolean', example: true },
          freeSlots: { type: 'integer', example: 14 },
        },
      },
      Slot: {
        type: 'object',
        properties: {
          time: { type: 'string', example: '10:00' },
          period: { type: 'string', enum: ['morning', 'afternoon'] },
          available: { type: 'boolean', example: true },
          remaining: { type: 'integer', example: 2 },
        },
      },
      NewBooking: {
        type: 'object',
        required: ['branchId', 'serviceId', 'date', 'time', 'fullName', 'phone'],
        properties: {
          branchId: { type: 'integer', example: 1 },
          serviceId: { type: 'string', example: 'customer-service' },
          date: { type: 'string', format: 'date', example: '2026-12-14' },
          time: { type: 'string', example: '10:00' },
          fullName: { type: 'string', example: 'أحمد محمود السعيد' },
          phone: { type: 'string', description: 'Egyptian mobile; spaces and +20 are accepted', example: '010 1234 5678' },
          nationalId: { type: 'string', description: 'Optional, 14 digits', example: '29801011234567' },
          sendSms: { type: 'boolean', default: true },
        },
      },
      UpdateBooking: {
        type: 'object',
        description: 'Same fields as NewBooking, all optional',
        properties: {
          date: { type: 'string', format: 'date', example: '2026-12-15' },
          time: { type: 'string', example: '11:30' },
          serviceId: { type: 'string', example: 'customer-service' },
          branchId: { type: 'integer', example: 1 },
          fullName: { type: 'string' },
          phone: { type: 'string' },
          nationalId: { type: 'string' },
          sendSms: { type: 'boolean' },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          reference: { type: 'string', example: 'NBE-84920' },
          branchId: { type: 'integer', example: 1 },
          serviceId: { type: 'string', example: 'customer-service' },
          date: { type: 'string', example: '2026-12-14' },
          time: { type: 'string', example: '10:00' },
          fullName: { type: 'string', example: 'أحمد محمود السعيد' },
          phone: { type: 'string', example: '01012345678' },
          nationalId: { type: 'string', nullable: true, example: '29801011234567' },
          sendSms: { type: 'boolean', example: true },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          branch: ref('Branch'),
          service: ref('Service'),
          dateLabelAr: { type: 'string', example: 'الإثنين، 14 ديسمبر 2026 - 10:00 صباحاً' },
          isUpcoming: { type: 'boolean', example: true },
          qrCodeUrl: { type: 'string', example: '/api/bookings/NBE-84920/qr' },
        },
      },
    },
  },
};
