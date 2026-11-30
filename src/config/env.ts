import env from "dotenv";

env.config();

function required(name: string): string {
  const value = process.env?.[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function readPort(): number {
  const value = process.env.PORT;
  if (!value || value.trim() === "") {
    return 3000;
  }

  const port = Number(value.trim());
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PORT must be a positive integer");
  }
  return port;
}

const port = readPort();

export const envConfig = {
  port,
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: required("JWT_EXPIRES_IN"),
};
