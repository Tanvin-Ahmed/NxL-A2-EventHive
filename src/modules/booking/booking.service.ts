import type { Db } from "../../config/db";
import { pool, withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { Messages } from "../../utils/messages";
import { toInt, toPrice } from "../../utils/time";
import type {
  BookingListItem,
  BookingListRecord,
  BookingRecord,
  BookingResponse,
  BookingWithEventRecord,
  CreateBookingInput,
  EventForBooking,
} from "./booking.interface";

const BOOKING_COLUMNS = `
  id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
`;

function toBookingResponse(booking: BookingRecord): BookingResponse {
  return {
    id: toInt(booking.id),
    event_id: toInt(booking.event_id),
    attendee_id: toInt(booking.attendee_id),
    tickets_booked: toInt(booking.tickets_booked),
    total_price: toPrice(booking.total_price),
    status: booking.status,
    created_at: new Date(booking.created_at).toISOString(),
    updated_at: new Date(booking.updated_at).toISOString(),
  };
}

function toBookingListItem(booking: BookingListRecord): BookingListItem {
  return {
    id: toInt(booking.id),
    event: {
      id: toInt(booking.event_id),
      title: booking.event_title,
      date: new Date(booking.event_date).toISOString(),
      location: booking.event_location,
    },
    tickets_booked: toInt(booking.tickets_booked),
    total_price: toPrice(booking.total_price),
    status: booking.status,
    created_at: new Date(booking.created_at).toISOString(),
  };
}

async function findEventForBooking(db: Db, id: number): Promise<EventForBooking | null> {
  const result = await db.query<EventForBooking>(
    `SELECT id, date, organizer_id, available_seats, price
     FROM events
     WHERE id = $1
     FOR UPDATE`,
    [id],
  );

  return result.rows[0] ?? null;
}

async function insertBooking(
  db: Db,
  input: {
    eventId: number;
    attendeeId: number;
    ticketsBooked: number;
    unitPrice: string;
  },
): Promise<BookingRecord> {
  const result = await db.query<BookingRecord>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, ROUND($4::numeric * $3::int, 2), 'confirmed')
     RETURNING ${BOOKING_COLUMNS}`,
    [input.eventId, input.attendeeId, input.ticketsBooked, input.unitPrice],
  );

  const booking = result.rows[0];
  if (!booking) {
    throw new Error("Failed to create booking");
  }

  return booking;
}

async function listByAttendee(attendeeId: number): Promise<BookingListRecord[]> {
  const result = await pool.query<BookingListRecord>(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );

  return result.rows;
}

async function findBookingById(db: Db, id: number): Promise<BookingWithEventRecord | null> {
  const result = await db.query<BookingWithEventRecord>(
    `SELECT
       b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price, b.status,
       b.created_at, b.updated_at, e.date AS event_date
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

async function findBookingForUpdate(db: Db, id: number): Promise<BookingWithEventRecord | null> {
  const result = await db.query<BookingWithEventRecord>(
    `SELECT
       b.id, b.event_id, b.attendee_id, b.tickets_booked, b.total_price, b.status,
       b.created_at, b.updated_at, e.date AS event_date
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.id = $1
     FOR UPDATE OF b`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function bookTickets(userId: number, input: CreateBookingInput): Promise<BookingResponse> {
  return withTransaction(async (client) => {
    const event = await findEventForBooking(client, input.event_id);
    if (!event) {
      throw new AppError(Messages.eventNotFound, 404);
    }

    if (toInt(event.organizer_id) === userId) {
      throw new AppError("Organizers cannot book their own events", 403);
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError("Cannot book tickets for an event that has already passed", 400);
    }

    if (toInt(event.available_seats) < input.tickets_booked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    const booking = await insertBooking(client, {
      eventId: toInt(event.id),
      attendeeId: userId,
      ticketsBooked: input.tickets_booked,
      unitPrice: String(event.price),
    });

    const seatUpdate = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $2, updated_at = NOW()
       WHERE id = $1 AND available_seats >= $2`,
      [toInt(event.id), input.tickets_booked],
    );
    if ((seatUpdate.rowCount ?? 0) === 0) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    return toBookingResponse(booking);
  });
}

export async function getUserBookings(userId: number): Promise<BookingListItem[]> {
  const bookings = await listByAttendee(userId);
  return bookings.map(toBookingListItem);
}

export async function cancelBooking(userId: number, bookingId: number): Promise<BookingResponse> {
  return withTransaction(async (client) => {
    const existing = await findBookingById(client, bookingId);
    if (!existing) {
      throw new AppError("Booking not found", 404);
    }

    const lockedEvent = await findEventForBooking(client, toInt(existing.event_id));
    if (!lockedEvent) {
      throw new AppError(Messages.eventNotFound, 404);
    }

    const booking = await findBookingForUpdate(client, bookingId);
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    if (toInt(booking.attendee_id) !== userId) {
      throw new AppError("You are not allowed to cancel this booking", 403);
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError("Cannot cancel a booking after the event has already started", 400);
    }

    const cancelledResult = await client.query<BookingRecord>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 AND status = 'confirmed'
       RETURNING ${BOOKING_COLUMNS}`,
      [toInt(booking.id)],
    );
    const cancelled = cancelledResult.rows[0];
    if (!cancelled) {
      throw new AppError("Booking is already cancelled", 409);
    }

    const restored = await client.query(
      `UPDATE events
       SET available_seats = available_seats + $2, updated_at = NOW()
       WHERE id = $1 AND available_seats + $2 <= total_seats`,
      [toInt(booking.event_id), toInt(booking.tickets_booked)],
    );
    if ((restored.rowCount ?? 0) === 0) {
      throw new AppError(Messages.invalidData, 400);
    }

    return toBookingResponse(cancelled);
  });
}
