import type { z } from "zod";
import type { loginSchema, signupSchema } from "./auth.validation";

export type UserRole = "attendee" | "organizer";

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface PublicUserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface LoginResult {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
}
