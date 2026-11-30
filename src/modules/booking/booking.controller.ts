import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { asyncHandler } from "../../utils/asyncHandler";
import { Messages } from "../../utils/messages";
import { sendSuccess } from "../../utils/response";
import type { CreateBookingInput } from "./booking.interface";
import * as bookingService from "./booking.service";

function requireUser(req: Request): { id: number } {
  if (!req.user) {
    throw new AppError(Messages.unauthorized, 401);
  }
  return req.user;
}

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const booking = await bookingService.bookTickets(user.id, req.body as CreateBookingInput);
  sendSuccess(res, 201, "Tickets booked successfully", booking);
});

export const getBookings = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const bookings = await bookingService.getUserBookings(user.id);
  sendSuccess(res, 200, "Bookings retrieved successfully", bookings);
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const booking = await bookingService.cancelBooking(user.id, Number(req.params.id));
  sendSuccess(res, 200, "Booking cancelled successfully", booking);
});
