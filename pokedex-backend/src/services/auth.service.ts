import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { GraphQLError } from 'graphql';
import { invalidInput } from '../lib/input.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db/prisma.js';
import { getJwtSecret, isAdminRole } from '../lib/security.js';

interface RegisterInput {
  username: string;
  email: string;
  password: string;
}

interface LoginInput {
  username: string;
  password: string;
}

interface PublicUser {
  id: number;
  username: string;
  email: string;
  isAdmin: boolean;
}

const USER_FIELDS = {
  id: true,
  username: true,
  email: true,
  role: true,
} as const;

const toPublicUser = (user: {
  id: number;
  username: string;
  email: string;
  role: unknown;
}): PublicUser => ({
  id: user.id,
  username: user.username,
  email: user.email,
  isAdmin: isAdminRole(user.role),
});

function signToken(userId: number): string {
  return jwt.sign({ userId }, getJwtSecret(), {
    expiresIn: '7d',
    algorithm: 'HS256',
  });
}

const DUMMY_PASSWORD_HASH = bcrypt.hashSync(randomBytes(32).toString('hex'), 12);

function invalidCredentials() {
  return new GraphQLError('Invalid username or password', { extensions: { code: 'UNAUTHENTICATED' } });
}

export const authService = {
  async register({ username, email, password }: RegisterInput) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      throw invalidInput('Username must be between 3 and 30 characters');
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
      throw invalidInput('Username contains invalid characters');
    }
    if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw invalidInput('A valid email is required');
    }
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      throw invalidInput('Password must be at least 8 characters and at most 72 UTF-8 bytes');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await prisma.user.create({
        data: { username: cleanUsername, email: cleanEmail, passwordHash },
        select: USER_FIELDS,
      });
      return { token: signToken(user.id), user: toPublicUser(user) };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw invalidInput('User with this email or username already exists');
      }
      throw error;
    }
  },

  async login({ username, password }: LoginInput) {
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    if (!cleanUsername || cleanUsername.length > 256 || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 4096) {
      throw invalidCredentials();
    }

    const user = await prisma.user.findUnique({
      where: { username: cleanUsername },
      select: { id: true, username: true, email: true, passwordHash: true, role: true },
    });
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !valid) throw invalidCredentials();

    return { token: signToken(user.id), user: toPublicUser(user) };
  },

  async me(userId: number): Promise<PublicUser | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_FIELDS,
    });
    return user ? toPublicUser(user) : null;
  },
};
