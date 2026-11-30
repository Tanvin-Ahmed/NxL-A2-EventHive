import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validateBody, validateParams } from "../../middleware/validate.middleware";
import { cancelBooking, createBooking, getBookings } from "./booking.controller";
import { bookingIdSchema, createBookingSchema } from "./booking.validation";

export const bookingRouter = Router();

bookingRouter.post("/", auth(), validateBody(createBookingSchema), createBooking);
bookingRouter.get("/", auth(), getBookings);
bookingRouter.patch("/:id/cancel", auth(), validateParams(bookingIdSchema), cancelBooking);
