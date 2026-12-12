# Bank Appointment Booking — Backend

🌐 **Live API:** https://bank-booking-backend.vercel.app/api · 📘 **Swagger:** https://bank-booking-backend.vercel.app/api-docs

A simple **Node.js + Express** backend for a bank branch appointment booking app (student project).

A customer picks a **branch**, then a **service**, then a **date and time slot**. They enter their **personal data** and receive a **booking ticket** with a reference number and a **QR code**. They can later **view, edit, or cancel** the booking.

Where bookings are saved:
- **Online (Vercel):** in a **PostgreSQL** database, permanently.
- **On your PC:** in `data/bookings.json`. No database to install; the file is created automatically.

The app picks by itself: if the `DATABASE_URL` environment variable is set it uses PostgreSQL, otherwise the JSON file.

---

## Run it on Windows (easiest way)

1. Download **`run-backend.bat`** and **double-click** it.
2. Click **Yes** if Windows asks for permission. This happens once, to install Node.js and to let phones connect.
   If you see *"Windows protected your PC"*, click **More info → Run anyway**.
3. Wait until you see **"Bank backend is running"**, then **keep the window open**.
4. Put the URL shown in the window into the Flutter app:

| Where the app runs | Base URL |
|---|---|
| Android emulator | `http://10.0.2.2:3000/api` |
| Real phone, **on the same Wi-Fi as the PC** | `http://<PC-IP>:3000/api` (printed in the window, e.g. `http://192.168.1.15:3000/api`) |

Next time, just double-click `run-backend.bat` again. It also downloads the latest version.

> The PC's IP can change when you reconnect to Wi-Fi. Always use the one printed in the window.

## Run it (developers)

```bash
npm install
npm run dev      # starts on http://localhost:3000 and restarts when files change
# or
npm start
```

To use a different port: `PORT=4000 npm start`

### 📘 Swagger UI

Open **http://localhost:3000/api-docs** to see every endpoint and try it from the browser (**Try it out → Execute**).
The raw OpenAPI spec is at `http://localhost:3000/api-docs.json`. You can import it into Postman.

---

## Project structure

```
src/
├── app.js               # the Express app: middlewares, routes, error handling
├── server.js            # starts the app on your PC (npm start)
├── config.js            # business rules: working days, hours, slot length, capacity
├── db.js                # bookings storage: PostgreSQL (if DATABASE_URL is set) or JSON file
├── schedule.js          # dates & time-slot logic (availability)
├── swagger.js           # OpenAPI spec for the Swagger UI page
├── data/
│   ├── branches.js      # regions + branches (static data)
│   └── services.js      # banking services (static data)
└── routes/
    ├── branches.js      # Step 1 + Step 3 endpoints
    ├── services.js      # Step 2 endpoints
    └── bookings.js      # Step 4, ticket, my appointments, edit, cancel
api/index.js             # entry point for Vercel
vercel.json              # Vercel settings
run-backend.bat          # one-click launcher for Windows
requests.http            # ready-made example requests
```

---

## Deploy online (Vercel, free, no credit card)

1. Sign in to [vercel.com](https://vercel.com) with GitHub.
2. **Add New → Project** → import this repository → **Deploy** (keep all default settings).
3. The API is at `https://<project>.vercel.app/api`, Swagger at `https://<project>.vercel.app/api-docs`.

Every `git push` redeploys automatically.

### Database (keeps bookings permanently)

1. In your Vercel project, open the **Storage** tab, then **Create Database** → **Neon (Postgres)** → **Free** plan.
2. **Connect** it to this project. Vercel adds `DATABASE_URL` to the project for you.
3. **Deployments** → latest one → **⋯** → **Redeploy**.

The app creates the `bookings` table by itself on the first request. You can see the rows in Vercel → **Storage** → your database → **Open in Neon** → **Tables**.

> Without a database, bookings on Vercel are kept in a temporary folder and disappear after some minutes without requests or after a redeploy.

---

## Business rules (`src/config.js`)

| Rule | Value |
|---|---|
| Working days | Sunday → Thursday (Friday & Saturday closed) |
| Working hours | 09:00 → 16:00 |
| Slot length | 30 minutes (09:00, 09:30, … 15:30) |
| Morning / afternoon | before 13:00 = morning, after = afternoon |
| Slot capacity | 2 customers per slot, per service, per branch |
| Booking window | the next 14 days |
| One booking per day | a phone number can only have one active booking per day |
| Timezone | Africa/Cairo |

Past time slots for today are marked as unavailable automatically.

---

## API

Base URL: `http://localhost:3000/api`

Every error has the same shape: `{ "error": "message" }`.

### Home screen

| Method | URL | Description |
|---|---|---|
| GET | `/branches/nearest?lat=30.05&lng=31.24` | Nearest branch + `distanceKm` |
| GET | `/bookings?phone=01012345678&upcoming=true` | Current upcoming bookings of the user |

### Step 1 — Choose branch

| Method | URL | Description |
|---|---|---|
| GET | `/regions` | Region tabs (Greater Cairo, Alexandria, …) |
| GET | `/branches?region=greater-cairo&search=نصر` | Branches list (both filters optional) |
| GET | `/branches/:id` | One branch |

### Step 2 — Choose service

| Method | URL | Description |
|---|---|---|
| GET | `/services` | All services (customer service, teller, cards, VIP, SME) |
| GET | `/services/:id` | One service |

### Step 3 — Choose date & time

| Method | URL | Description |
|---|---|---|
| GET | `/branches/:id/dates?serviceId=customer-service` | Next 14 days with `available` flag |
| GET | `/branches/:id/slots?serviceId=customer-service&date=2026-12-14` | Slots split into `morning` / `afternoon` |

Example slot: `{ "time": "10:00", "period": "morning", "available": true, "remaining": 2 }`

### Step 4 — Customer info & confirm

`POST /bookings`

```json
{
  "branchId": 1,
  "serviceId": "customer-service",
  "date": "2026-12-14",
  "time": "10:00",
  "fullName": "أحمد محمود السعيد",
  "phone": "010 1234 5678",
  "nationalId": "29801011234567",
  "sendSms": true
}
```

- `nationalId` is optional (14 digits).
- `sendSms` is optional (default `true`).
- `phone` accepts `01012345678`, `010 1234 5678` or `+20 10 1234 5678`.

Response `201`: the booking, with full `branch` and `service` objects, an Arabic date label (`"الإثنين، 14 ديسمبر 2026 - 10:00 صباحاً"`) and `qrCodeUrl`.

Possible errors: `400` (invalid data), `409` (slot is full, or the phone number already has a booking that day).

### Ticket, my appointments, edit, cancel

| Method | URL | Description |
|---|---|---|
| GET | `/bookings/:reference` | Booking details (e.g. `NBE-84920`) |
| GET | `/bookings/:reference/qr` | QR code **PNG image**, usable directly in `<img src>` |
| GET | `/bookings?phone=01012345678` | All bookings of a phone number (history) |
| PATCH | `/bookings/:reference` | Edit booking: send only the fields you want to change |
| PATCH | `/bookings/:reference/cancel` | Cancel booking |

---

## Notes

- **SMS is simulated**: messages are printed in the server console (📱 lines).
- To reset all bookings on your PC, delete the `data/` folder.
- To try every endpoint quickly, open `requests.http` with the VS Code **REST Client** extension, or copy the requests into Postman.
