// A very small "database": bookings are kept in memory and saved to a JSON file,
// so they survive a server restart. No database server needs to be installed.
const fs = require('fs');
const path = require('path');

// On Vercel the project folder is read-only, only /tmp can be written to.
const DB_FILE = process.env.VERCEL
  ? '/tmp/bookings.json'
  : path.join(__dirname, '..', 'data', 'bookings.json');

function load() {
  if (!fs.existsSync(DB_FILE)) return [];
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

const bookings = load();

function save() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(bookings, null, 2));
}

module.exports = { bookings, save };
