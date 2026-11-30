# EventHive

EventHive is a backend API for community events and ticket booking. Organizers create events with a seat limit and price. Attendees browse events, book tickets, and cancel their own bookings. Seat counts update when tickets are booked or cancelled.

## Tech stack

- Node.js
- TypeScript (`strict`)
- Express 5
- PostgreSQL with `pg` (`Pool`) and parameterized SQL
- Zod for request validation
- bcrypt for password hashing
- jsonwebtoken for authentication

## Folder structure

```text
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── database/
    │   ├── init.ts
    │   └── schema.sql
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   └── validate.middleware.ts
    ├── types/
    │   └── express.d.ts
    ├── utils/
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module is split into `route`, `controller`, `service`, `validation`, and `interface` files.

## Setup

Copy `.env.example` to `.env` and set:

```text
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/eventhive
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

```bash
npm install
npm run dev
```

Base URL: `http://localhost:5000` (or the `PORT` in `.env`). If `PORT` is omitted, the server uses `3000`.

Protected routes accept either header:

```text
Authorization: Bearer <token>
Authorization: <token>
```

## Response format

Success:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

`errors` is included for validation failures. Other errors return `success` and `message` only.

## API endpoints

### 1. Register

`POST /api/v1/auth/signup` — public

`role` is optional. It defaults to `attendee`. Allowed values are `attendee` and `organizer`.

Request:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Response `201`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation, `409` email already registered.

### 2. Login

`POST /api/v1/auth/login` — public

Request:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Response `200`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation, `401` invalid email or password.

### 3. Create event

`POST /api/v1/events` — organizer only

Request:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

Response `201`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

`organizer_id` comes from the token. `available_seats` starts equal to `total_seats`. `price` is returned as a two-decimal string.

Errors: `400` validation, `401` missing or invalid token, `403` caller is not an organizer.

### 4. List events

`GET /api/v1/events` — public

Optional query: `search` matches `title` or `description`, case-insensitive. Results are newest first. An empty list is still `200`.

```text
GET /api/v1/events
GET /api/v1/events?search=TypeScript
```

Response `200`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

### 5. Get one event

`GET /api/v1/events/:id` — public

```text
GET /api/v1/events/1
```

Response `200`:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found.

### 6. Update event

`PATCH /api/v1/events/:id` — organizer who created the event

Send at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

```text
PATCH /api/v1/events/1
```

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Response `200`:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

When `total_seats` changes, `available_seats` becomes `new total - confirmed tickets already sold`. A total below the number sold returns `400`. Changing `price` affects only future bookings.

Errors: `400` validation, empty body, or total seats below tickets sold, `401`, `403` not the owner, `404` event not found.

### 7. Delete event

`DELETE /api/v1/events/:id` — organizer who created the event

```text
DELETE /api/v1/events/1
```

Response `200`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Deletion is rejected with `400` when the event still has confirmed bookings. Cancelled bookings are removed with the event.

Errors: `400` confirmed bookings exist, `401`, `403` not the owner, `404` event not found.

### 8. Book tickets

`POST /api/v1/bookings` — any logged-in user, except the organizer of that event

Request:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Response `201`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

`total_price` is `tickets_booked * event.price`. The event's `available_seats` decreases by `tickets_booked`.

Errors: `400` validation, not enough seats, or the event date has passed, `401`, `403` organizer booking their own event, `404` event not found.

### 9. List my bookings

`GET /api/v1/bookings` — any logged-in user

Returns only that user's bookings, newest first.

Response `200`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty list is `200` with `"data": []`.

Errors: `401` missing or invalid token.

### 10. Cancel a booking

`PATCH /api/v1/bookings/:id/cancel` — the user who owns the booking

```text
PATCH /api/v1/bookings/1/cancel
```

No request body.

Response `200`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Cancelled seats are added back to `available_seats`.

Errors: `400` invalid id or the event has already started, `401`, `403` booking belongs to someone else, `404` booking not found, `409` already cancelled.
