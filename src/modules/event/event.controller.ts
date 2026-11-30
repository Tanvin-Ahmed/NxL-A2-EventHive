import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { asyncHandler } from "../../utils/asyncHandler";
import { Messages } from "../../utils/messages";
import { readSearch } from "../../utils/params";
import { sendSuccess } from "../../utils/response";
import type { CreateEventInput, UpdateEventInput } from "./event.interface";
import * as eventService from "./event.service";

function requireUser(req: Request): { id: number } {
  if (!req.user) {
    throw new AppError(Messages.unauthorized, 401);
  }
  return req.user;
}

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const event = await eventService.createEvent(user.id, req.body as CreateEventInput);
  sendSuccess(res, 201, "Event created successfully", event);
});

export const getEvents = asyncHandler(async (req: Request, res: Response) => {
  const events = await eventService.getEvents(readSearch(req));
  sendSuccess(res, 200, "Events retrieved successfully", events);
});

export const getEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await eventService.getEvent(Number(req.params.id));
  sendSuccess(res, 200, "Event retrieved successfully", event);
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  const event = await eventService.updateEvent(user.id, Number(req.params.id), req.body as UpdateEventInput);
  sendSuccess(res, 200, "Event updated successfully", event);
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response) => {
  const user = requireUser(req);
  await eventService.deleteEvent(user.id, Number(req.params.id));
  sendSuccess(res, 200, "Event deleted successfully", null);
});
