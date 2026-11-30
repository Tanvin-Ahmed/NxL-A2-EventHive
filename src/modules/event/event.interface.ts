import type { z } from "zod";
import type { createEventSchema, updateEventSchema } from "./event.validation";

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizerRecord extends EventRecord {
  organizer_name: string;
  organizer_email: string;
  organizer_user_id: number;
}

export interface EventResponse {
  id: number;
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: string;
  updated_at: string;
}

export interface EventDetailResponse extends EventResponse {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}
