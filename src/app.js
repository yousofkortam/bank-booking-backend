// The Express app: middlewares + routes. It does NOT start listening:
// - src/server.js starts it on your PC
// - api/index.js gives it to Vercel

// All dates and times in the app are Cairo time.
process.env.TZ = 'Africa/Cairo';

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger');
const db = require('./db');

const app = express();

app.use(cors()); // allow the frontend (any origin) to call the API
app.use(express.json());

// Simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/', (req, res) => {
  res.json({
    message: 'Bank Appointment Booking API is running 🚀',
    docs: '/api-docs',
    storage: db.type, // "postgres" or "json-file": handy to check the database is connected
  });
});

// Swagger UI: interactive API documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/api-docs.json', (req, res) => res.json(swaggerDocument));

app.use('/api', require('./routes/branches'));
app.use('/api', require('./routes/services'));
app.use('/api', require('./routes/bookings'));

// Unknown route
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Any unexpected error (bad JSON body, crash, ...)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

module.exports = app;
