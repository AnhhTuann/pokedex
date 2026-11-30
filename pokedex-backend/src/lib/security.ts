import { GraphQLError } from 'graphql';
import jwt from 'jsonwebtoken';
import { prisma } from '../db/prisma.js';

export const MIN_JWT_SECRET_LENGTH = 32;

export interface AuthenticatedUser {
  userId: number;
}

export interface GraphQLContext {
  user?: AuthenticatedUser | null;
  clientIp?: string;
}

/** Requires an explicitly configured signing secret; no predictable fallback. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be configured with at least ${MIN_JWT_SECRET_LENGTH} characters`
    );
  }
  return secret;
}

/** Fail fast at startup rather than accepting a broken runtime configuration. */
export function assertServerConfig(): void {
  getJwtSecret();
  if (!process.env.DATABASE_URL?.trim()) throw new Error('DATABASE_URL must be configured');
  let database: URL;
  try { database = new URL(process.env.DATABASE_URL); } catch { throw new Error('DATABASE_URL must be a PostgreSQL URL'); }
  if (!['postgres:', 'postgresql:'].includes(database.protocol)) throw new Error('DATABASE_URL must be a PostgreSQL URL');
  getServerPort();
  getProxyHops();
  for (const origin of getAllowedCorsOrigins()) {
    let parsed: URL;
    try { parsed = new URL(origin); } catch { throw new Error('CORS_ORIGIN must contain HTTP origins'); }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error('CORS_ORIGIN must contain HTTP origins without paths or credentials');
    }
  }
}

/** Accepts only the `Bearer <token>` form, case-insensitively. */
export function readBearerToken(header?: string): string | null {
  if (!header || header.length > 4096) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

/** Validates both the signature and the shape of our own token claims. */
export function verifyAccessToken(token: string, secret: string): AuthenticatedUser | null {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'], maxAge: '7d' });
    if (typeof payload === 'string' || typeof payload.exp !== 'number') return null;
    const userId = payload.userId;
    if (!Number.isInteger(userId) || (userId as number) <= 0) return null;
    return { userId: userId as number };
  } catch {
    return null;
  }
}

export function requireUser(context?: GraphQLContext | null): number {
  const userId = context?.user?.userId;
  if (!Number.isInteger(userId) || (userId as number) <= 0) {
    throw new GraphQLError('Authentication required', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  return userId as number;
}

export function isAdminRole(role: unknown): boolean {
  return role === 'ADMIN';
}

/**
 * Privilege is always read from the database. No frontend value, token claim or
 * default account can grant access. If the role migration has not been applied
 * this throws (fail closed) and the operator must apply the reviewed SQL.
 */
export async function requireAdmin(context?: GraphQLContext | null): Promise<number> {
  const userId = requireUser(context);
  let user: { role: unknown } | null;
  try {
    user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
  } catch {
    // Fail closed with a uniform error (e.g. if the role migration is missing).
    throw new GraphQLError('Admin access required', { extensions: { code: 'FORBIDDEN' } });
  }
  if (!user || !isAdminRole(user.role)) {
    throw new GraphQLError('Admin access required', { extensions: { code: 'FORBIDDEN' } });
  }
  return userId;
}

/** Defaults to the local Vite dev origin; production should set CORS_ORIGIN. */
export function getAllowedCorsOrigins(raw?: string): string[] {
  const configured = (raw ?? process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return configured.length > 0 ? Array.from(new Set(configured)) : ['http://localhost:5173'];
}

export function getServerPort(raw = process.env.PORT): number {
  if (!raw) return 3000;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535');
  return port;
}

export function getProxyHops(raw = process.env.TRUST_PROXY_HOPS): number {
  const hops = Number(raw ?? 0);
  if (!Number.isInteger(hops) || hops < 0 || hops > 5) throw new Error('TRUST_PROXY_HOPS must be between 0 and 5');
  return hops;
}
