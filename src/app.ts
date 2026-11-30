import express, { type NextFunction, type Request, type Response } from "express";
import { errorHandler } from "./middleware/error.middleware";
import { AppError } from "./utils/AppError";
import { sendSuccess } from "./utils/response";
import { initDatabase } from "./database/init";
import { authRouter } from "./modules/auth/auth.route";
import { bookingRouter } from "./modules/booking/booking.route";
import { eventRouter } from "./modules/event/event.route";

export const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  sendSuccess(res, 200, "EventHive API is running", {
    name: "EventHive API",
  });
});

let databaseReady: Promise<void> | undefined;

function ensureDatabase(): Promise<void> {
  if (!databaseReady) {
    databaseReady = initDatabase().catch((error: unknown) => {
      databaseReady = undefined;
      throw error;
    });
  }
  return databaseReady;
}

app.use((_req: Request, _res: Response, next: NextFunction) => {
  ensureDatabase()
    .then(() => next())
    .catch(next);
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError("Route not found", 404));
}, errorHandler);

export default app;