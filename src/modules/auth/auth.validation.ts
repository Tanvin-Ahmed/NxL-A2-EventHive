import { z } from "zod";

export const signupSchema = z.object({
  name: z
    .string({ required_error: "Name is required", invalid_type_error: "Name must be a string" })
    .trim()
    .min(1, "Name is required"),
  email: z
    .string({ required_error: "Email is required", invalid_type_error: "Email must be a string" })
    .trim()
    .min(1, "Email is required")
    .email("Invalid email address"),
  password: z
    .string({ required_error: "Password is required", invalid_type_error: "Password must be a string" })
    .min(1, "Password is required"),
  role: z
    .enum(["attendee", "organizer"], {
      errorMap: () => ({ message: "Role must be attendee or organizer" }),
    })
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required", invalid_type_error: "Email must be a string" })
    .trim()
    .min(1, "Email is required")
    .email("Invalid email address"),
  password: z
    .string({ required_error: "Password is required", invalid_type_error: "Password must be a string" })
    .min(1, "Password is required"),
});
