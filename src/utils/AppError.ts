export interface FieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly errors?: FieldError[];

  constructor(message: string, statusCode: number, errors?: FieldError[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (errors && errors.length > 0) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
