import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number({
      required_error: "Event id is required",
      invalid_type_error: "Event id must be a number",
    })
    .int("Event id must be an integer")
    .positive("Event id must be greater than 0")
    .max(2147483647, "Event id is invalid"),
  tickets_booked: z
    .number({
      required_error: "Tickets booked is required",
      invalid_type_error: "Tickets booked must be a number",
    })
    .int("Tickets booked must be an integer")
    .min(1, "Must be at least 1")
    .max(2147483647, "Tickets booked is too large"),
});

export const bookingIdSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid id")
    .refine((value) => {
      const id = Number(value);
      return Number.isSafeInteger(id) && id <= 2147483647;
    }, "Invalid id"),
});
