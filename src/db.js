// Where bookings are stored:
// - DATABASE_URL is set (on Vercel, after connecting the Postgres database) -> PostgreSQL, permanent
// - DATABASE_URL is not set (on your PC)                                    -> data/bookings.json file
//
// Both work the same way for the rest of the app: getAll(), insert(booking), update(booking).
const fs = require('fs');
const path = require('path');

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;

// ======================= PostgreSQL =======================

let pool;
let tableReady;

function getPool() {
  if (!pool) {
    const { Pool, types } = require('pg');
    types.setTypeParser(1082, (value) => value); // return DATE columns as "2026-12-14", not a JS Date
    pool = new Pool({ connectionString: DATABASE_URL, max: 3 });
  }
  return pool;
}

// Creates the bookings table the first time the app runs. No need to write any SQL by hand.
function ensureTable() {
  if (!tableReady) {
    tableReady = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS bookings (
          reference   TEXT PRIMARY KEY,
          branch_id   INTEGER NOT NULL,
          service_id  TEXT NOT NULL,
          date        DATE NOT NULL,
          time        VARCHAR(5) NOT NULL,
          full_name   TEXT NOT NULL,
          phone       VARCHAR(11) NOT NULL,
          national_id VARCHAR(14),
          send_sms    BOOLEAN NOT NULL DEFAULT TRUE,
          status      TEXT NOT NULL DEFAULT 'confirmed',
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )
      .catch((err) => {
        tableReady = null; // try again on the next request
        throw err;
      });
  }
  return tableReady;
}

// Database row (snake_case) -> booking object used by the app (camelCase)
function fromRow(row) {
  return {
    reference: row.reference,
    branchId: row.branch_id,
    serviceId: row.service_id,
    date: row.date,
    time: row.time,
    fullName: row.full_name,
    phone: row.phone,
    nationalId: row.national_id,
    sendSms: row.send_sms,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

// Booking object -> values in the same order as the table columns
function toValues(b) {
  return [b.reference, b.branchId, b.serviceId, b.date, b.time, b.fullName, b.phone,
    b.nationalId, b.sendSms, b.status, b.createdAt, b.updatedAt];
}

const postgres = {
  type: 'postgres',
  name: 'PostgreSQL database',

  // Loading all bookings is fine for a small project like this one.
  async getAll() {
    await ensureTable();
    const { rows } = await getPool().query('SELECT * FROM bookings ORDER BY date, time');
    return rows.map(fromRow);
  },

  async insert(booking) {
    await ensureTable();
    await getPool().query(
      `INSERT INTO bookings (reference, branch_id, service_id, date, time, full_name, phone,
                             national_id, send_sms, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      toValues(booking)
    );
  },

  async update(booking) {
    await ensureTable();
    await getPool().query(
      `UPDATE bookings
       SET branch_id = $2, service_id = $3, date = $4, time = $5, full_name = $6, phone = $7,
           national_id = $8, send_sms = $9, status = $10, created_at = $11, updated_at = $12
       WHERE reference = $1`,
      toValues(booking)
    );
  },
};

// ======================= JSON file =======================

// On Vercel without a database, only /tmp can be written to (and it is NOT permanent there).
const DB_FILE = process.env.VERCEL ? '/tmp/bookings.json' : path.join(__dirname, '..', 'data', 'bookings.json');

let list;

function load() {
  if (!list) list = fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : [];
  return list;
}

function save() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(list, null, 2));
}

const jsonFile = {
  type: 'json-file',
  name: `JSON file (${DB_FILE})`,

  async getAll() {
    return load().map((b) => ({ ...b })); // copies, so changes only count after insert/update
  },

  async insert(booking) {
    load().push({ ...booking });
    save();
  },

  async update(booking) {
    const index = load().findIndex((b) => b.reference === booking.reference);
    list[index] = { ...booking };
    save();
  },
};

module.exports = DATABASE_URL ? postgres : jsonFile;
