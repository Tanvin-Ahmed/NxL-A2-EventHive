import { z } from "zod";

const titleField = z
  .string({ required_error: "Title is required", invalid_type_error: "Title must be a string" })
  .trim()
  .min(1, "Title is required");

const descriptionField = z
  .string({
    required_error: "Description is required",
    invalid_type_error: "Description must be a string",
  })
  .trim()
  .min(1, "Description is required");

const categoryField = z
  .string({ required_error: "Category is required", invalid_type_error: "Category must be a string" })
  .trim()
  .min(1, "Category is required");

const dateField = z
  .string({ required_error: "Date is required", invalid_type_error: "Date must be a string" })
  .datetime({ offset: true, message: "Date must be a valid ISO datetime" });

const locationField = z
  .string({ required_error: "Location is required", invalid_type_error: "Location must be a string" })
  .trim()
  .min(1, "Location is required");

const totalSeatsField = z
  .number({
    required_error: "Total seats is required",
    invalid_type_error: "Total seats must be a number",
  })
  .int("Total seats must be an integer")
  .positive("Total seats must be greater than 0");

const priceField = z
  .number({ required_error: "Price is required", invalid_type_error: "Price must be a number" })
  .min(0, "Price must be 0 or greater");

export const createEventSchema = z.object({
  title: titleField,
  description: descriptionField,
  category: categoryField,
  date: dateField,
  location: locationField,
  total_seats: totalSeatsField,
  price: priceField,
});

export const updateEventSchema = z
  .object({
    title: titleField.optional(),
    description: descriptionField.optional(),
    category: categoryField.optional(),
    date: dateField.optional(),
    location: locationField.optional(),
    total_seats: totalSeatsField.optional(),
    price: priceField.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
    path: ["body"],
  });

export const eventIdSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid id")
    .refine((value) => {
      const id = Number(value);
      return Number.isSafeInteger(id) && id <= 2147483647;
    }, "Invalid id"),
});
