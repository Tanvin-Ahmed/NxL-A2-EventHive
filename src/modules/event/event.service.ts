import type { Db } from "../../config/db";
import { pool, withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { Messages } from "../../utils/messages";
import { toInt, toPrice } from "../../utils/time";
import type {
  CreateEventInput,
  EventDetailResponse,
  EventRecord,
  EventResponse,
  EventWithOrganizerRecord,
  UpdateEventInput,
} from "./event.interface";

const EVENT_COLUMNS = `
  id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at
`;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function toEventResponse(event: EventRecord): EventResponse {
  return {
    id: toInt(event.id),
    title: event.title,
    description: event.description,
    category: event.category,
    date: new Date(event.date).toISOString(),
    location: event.location,
    total_seats: toInt(event.total_seats),
    available_seats: toInt(event.available_seats),
    price: toPrice(event.price),
    organizer_id: toInt(event.organizer_id),
    created_at: new Date(event.created_at).toISOString(),
    updated_at: new Date(event.updated_at).toISOString(),
  };
}

function toEventDetailResponse(event: EventWithOrganizerRecord): EventDetailResponse {
  return {
    id: toInt(event.id),
    title: event.title,
    description: event.description,
    category: event.category,
    date: new Date(event.date).toISOString(),
    location: event.location,
    total_seats: toInt(event.total_seats),
    available_seats: toInt(event.available_seats),
    price: toPrice(event.price),
    organizer_id: toInt(event.organizer_id),
    organizer: {
      id: toInt(event.organizer_user_id),
      name: event.organizer_name,
      email: event.organizer_email,
    },
    created_at: new Date(event.created_at).toISOString(),
    updated_at: new Date(event.updated_at).toISOString(),
  };
}

async function insertEvent(input: {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  totalSeats: number;
  price: string;
  organizerId: number;
}): Promise<EventRecord> {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events (
       title, description, category, date, location,
       total_seats, available_seats, price, organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.totalSeats,
      input.price,
      input.organizerId,
    ],
  );

  const event = result.rows[0];
  if (!event) {
    throw new Error("Failed to create event");
  }

  return event;
}

async function listEventRows(search?: string): Promise<EventRecord[]> {
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    const result = await pool.query<EventRecord>(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 ESCAPE '\\' OR description ILIKE $1 ESCAPE '\\'
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
}

async function findEventById(db: Db, id: number, lock = false): Promise<EventRecord | null> {
  const result = await db.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     WHERE id = $1
     ${lock ? "FOR UPDATE" : ""}`,
    [id],
  );

  return result.rows[0] ?? null;
}

async function findEventWithOrganizer(id: number): Promise<EventWithOrganizerRecord | null> {
  const result = await pool.query<EventWithOrganizerRecord>(
    `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       e.created_at, e.updated_at,
       u.id AS organizer_user_id,
       u.name AS organizer_name,
       u.email AS organizer_email
     FROM events e
     INNER JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

async function countConfirmedTickets(db: Db, eventId: number): Promise<number> {
  const result = await db.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );

  return Number(result.rows[0]?.sold ?? 0);
}

async function updateEventRow(
  db: Db,
  id: number,
  input: UpdateEventInput,
  availableSeats?: number,
): Promise<EventRecord> {
  const sets: string[] = [];
  const values: unknown[] = [];

  const add = (column: string, value: unknown): void => {
    values.push(value);
    sets.push(`${column} = $${values.length}`);
  };

  if (input.title !== undefined) add("title", input.title);
  if (input.description !== undefined) add("description", input.description);
  if (input.category !== undefined) add("category", input.category);
  if (input.date !== undefined) add("date", input.date);
  if (input.location !== undefined) add("location", input.location);
  if (input.total_seats !== undefined) add("total_seats", input.total_seats);
  if (availableSeats !== undefined) add("available_seats", availableSeats);
  if (input.price !== undefined) add("price", input.price.toFixed(2));

  sets.push("updated_at = NOW()");
  values.push(id);

  const result = await db.query<EventRecord>(
    `UPDATE events
     SET ${sets.join(", ")}
     WHERE id = $${values.length}
     RETURNING ${EVENT_COLUMNS}`,
    values,
  );

  const event = result.rows[0];
  if (!event) {
    throw new Error("Failed to update event");
  }

  return event;
}

export async function createEvent(organizerId: number, input: CreateEventInput): Promise<EventResponse> {
  const event = await insertEvent({
    title: input.title,
    description: input.description,
    category: input.category,
    date: input.date,
    location: input.location,
    totalSeats: input.total_seats,
    price: input.price.toFixed(2),
    organizerId,
  });

  return toEventResponse(event);
}

export async function getEvents(search?: string): Promise<EventResponse[]> {
  const events = await listEventRows(search);
  return events.map(toEventResponse);
}

export async function getEvent(id: number): Promise<EventDetailResponse> {
  const event = await findEventWithOrganizer(id);
  if (!event) {
    throw new AppError(Messages.eventNotFound, 404);
  }

  return toEventDetailResponse(event);
}

export async function updateEvent(userId: number, id: number, input: UpdateEventInput): Promise<EventResponse> {
  return withTransaction(async (client) => {
    const event = await findEventById(client, id, true);
    if (!event) {
      throw new AppError(Messages.eventNotFound, 404);
    }

    if (toInt(event.organizer_id) !== userId) {
      throw new AppError("You are not allowed to update this event", 403);
    }

    let availableSeats: number | undefined;
    if (input.total_seats !== undefined) {
      const sold = await countConfirmedTickets(client, id);
      availableSeats = input.total_seats - sold;
      if (availableSeats < 0) {
        throw new AppError("total_seats cannot be less than the number of tickets already sold", 400);
      }
    }

    const updated = await updateEventRow(client, id, input, availableSeats);
    return toEventResponse(updated);
  });
}

export async function deleteEvent(userId: number, id: number): Promise<void> {
  await withTransaction(async (client) => {
    const event = await findEventById(client, id, true);
    if (!event) {
      throw new AppError(Messages.eventNotFound, 404);
    }

    if (toInt(event.organizer_id) !== userId) {
      throw new AppError("You are not allowed to delete this event", 403);
    }

    const sold = await countConfirmedTickets(client, id);
    if (sold > 0) {
      throw new AppError("Cannot delete an event with confirmed bookings", 400);
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
  });
}
