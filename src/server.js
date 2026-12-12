// Starts the server on your PC (npm start / run-backend.bat).
const os = require('os');
const app = require('./app');
const config = require('./config');
const db = require('./db');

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
  console.log('');
  console.log('==============================================================');
  console.log(' ✅ Bank backend is running. KEEP THIS WINDOW OPEN.');
  console.log('==============================================================');
  console.log(` 📘 Swagger docs (on this PC):   http://localhost:${port}/api-docs`);
  console.log(` 💾 Bookings saved in:           ${db.name}`);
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
