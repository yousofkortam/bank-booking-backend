// All dates and times in the app are Cairo time.
process.env.TZ = 'Africa/Cairo';

const os = require('os');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const swaggerDocument = require('./swagger');

const app = express();

app.use(cors()); // allow the frontend (any origin) to call the API
app.use(express.json());

// Simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'Bank Appointment Booking API is running 🚀', docs: '/api-docs' });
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

// The PC's Wi-Fi / LAN addresses, e.g. ["192.168.1.15"]: a real phone uses these to reach the server
function getLocalIps() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((net) => net.family === 'IPv4' && !net.internal)
    .map((net) => net.address);
}

// '0.0.0.0' = accept connections from other devices (phones), not only from this PC
app.listen(config.PORT, '0.0.0.0', () => {
  const port = config.PORT;

  // On Render, print the public URL instead of the local ones
  if (process.env.RENDER_EXTERNAL_URL) {
    console.log(`✅ Server running on ${process.env.RENDER_EXTERNAL_URL}`);
    console.log(`📘 Swagger docs on ${process.env.RENDER_EXTERNAL_URL}/api-docs`);
    return;
  }

  console.log('');
  console.log('==============================================================');
  console.log(' ✅ Bank backend is running. KEEP THIS WINDOW OPEN.');
  console.log('==============================================================');
  console.log(` 📘 Swagger docs (on this PC):   http://localhost:${port}/api-docs`);
  console.log('');
  console.log(' 📱 Base URL to put in the Flutter app:');
  console.log(`    Android emulator:            http://10.0.2.2:${port}/api`);
  console.log(`    iOS simulator / web:         http://localhost:${port}/api`);
  for (const ip of getLocalIps()) {
    console.log(`    Real phone (same Wi-Fi):     http://${ip}:${port}/api`);
  }
  console.log('==============================================================');
  console.log('');
});
