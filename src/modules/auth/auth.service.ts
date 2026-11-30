import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db";
import { envConfig } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { Messages } from "../../utils/messages";
import { pgErrorCode } from "../../utils/pgError";
import { toInt } from "../../utils/time";
import type {
  LoginInput,
  LoginResult,
  PublicUser,
  PublicUserRecord,
  SignupInput,
  UserRecord,
  UserRole,
} from "./auth.interface";

const SALT_ROUNDS = 10;
const PUBLIC_COLUMNS = "id, name, email, role, created_at, updated_at";

async function findByEmail(email: string): Promise<UserRecord | null> {
  const result = await pool.query<UserRecord>(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [email],
  );

  return result.rows[0] ?? null;
}

async function insertUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}): Promise<PublicUserRecord> {
  const result = await pool.query<PublicUserRecord>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_COLUMNS}`,
    [input.name, input.email, input.passwordHash, input.role],
  );

  const user = result.rows[0];
  if (!user) {
    throw new Error("Failed to create user");
  }

  return user;
}

function toPublicUser(user: PublicUserRecord): PublicUser {
  return {
    id: toInt(user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: new Date(user.created_at).toISOString(),
    updated_at: new Date(user.updated_at).toISOString(),
  };
}

function signToken(id: number, role: UserRole): string {
  return jwt.sign({ id, role }, envConfig.jwtSecret, {
    expiresIn: envConfig.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

export async function register(input: SignupInput): Promise<PublicUser> {
  const existing = await findByEmail(input.email);
  if (existing) {
    throw new AppError(Messages.emailTaken, 409);
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    const user = await insertUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role ?? "attendee",
    });
    return toPublicUser(user);
  } catch (error) {
    if (pgErrorCode(error) === "23505") {
      throw new AppError(Messages.emailTaken, 409);
    }
    throw error;
  }
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await findByEmail(input.email);
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);
  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  return {
    token: signToken(toInt(user.id), user.role),
    user: {
      id: toInt(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
