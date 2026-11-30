import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validateBody, validateParams } from "../../middleware/validate.middleware";
import { createEvent, deleteEvent, getEvent, getEvents, updateEvent } from "./event.controller";
import { createEventSchema, eventIdSchema, updateEventSchema } from "./event.validation";

export const eventRouter = Router();

eventRouter.get("/", getEvents);
eventRouter.get("/:id", validateParams(eventIdSchema), getEvent);
eventRouter.post("/", auth("organizer"), validateBody(createEventSchema), createEvent);
eventRouter.patch("/:id", auth(), validateParams(eventIdSchema), validateBody(updateEventSchema), updateEvent);
eventRouter.delete("/:id", auth(), validateParams(eventIdSchema), deleteEvent);
