import type { z } from "zod";
import type { createBookingSchema } from "./booking.validation";

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export interface EventForBooking {
  id: number;
  date: Date;
  organizer_id: number;
  available_seats: number;
  price: string;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEventRecord extends BookingRecord {
  event_date: Date;
}

export interface BookingListRecord {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

export interface BookingResponse {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: string;
  updated_at: string;
}

export interface BookingListItem {
  id: number;
  event: {
    id: number;
    title: string;
    date: string;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: string;
}
