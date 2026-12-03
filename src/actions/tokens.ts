'use server';

import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { apiTokens, projects } from '@/db/schema';
import { requireSession } from '@/lib/session';

const createTokenSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  name: z.string().trim().min(1, 'Nama token wajib diisi.').max(60),
  scope: z.enum(['read', 'write']).default('read'),
  environment: z.enum(['development', 'staging', 'production']).default('production'),
  expiresInDays: z.number().int().positive().optional(),
});

const revokeTokenSchema = z.object({
  tokenId: z.string().uuid('Token ID tidak valid.'),
});

const deleteTokenSchema = z.object({
  tokenId: z.string().uuid('Token ID tidak valid.'),
});

export interface APIToken {
  id: string;
  projectId: string;
  userId: string;
  name: string;
  tokenPrefix: string;
  scope: 'read' | 'write';
  environment: 'development' | 'staging' | 'production';
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  revokedAt: Date | null;
}

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(
      result.error.issues.map((i) => i.message).filter(Boolean).join(', ') ||
        'Input tidak valid.'
    );
  }
  return result.data;
}

async function assertProjectOwnership(projectId: string, userId: string) {
  const [project] = await db
    .select({ id: projects.id, userId: projects.userId })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);

  if (!project) {
    throw new Error('Project tidak ditemukan atau akses ditolak.');
  }
  return project;
}

export async function createToken(input: z.infer<typeof createTokenSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { token: string; tokenData: APIToken };
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(createTokenSchema, input);

  await assertProjectOwnership(parsed.projectId, session.user.id);

  // Generate token: zv_<env>_<random>
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const envPrefix = parsed.environment === 'production' ? 'live' : parsed.environment === 'staging' ? 'staging' : 'dev';
  const token = `zv_${envPrefix}_${rawToken}`;

  // Hash token for storage
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const tokenPrefix = token.slice(0, 12); // zv_live_xxxx

  const expiresAt = parsed.expiresInDays
    ? new Date(Date.now() + parsed.expiresInDays * 24 * 60 * 60 * 1000)
    : undefined;

  const [created] = await db
    .insert(apiTokens)
    .values({
      projectId: parsed.projectId,
      userId: session.user.id,
      name: parsed.name,
      tokenHash,
      tokenPrefix,
      scope: parsed.scope,
      environment: parsed.environment,
      expiresAt,
    } as typeof apiTokens.$inferInsert)
    .returning({
      id: apiTokens.id,
      projectId: apiTokens.projectId,
      userId: apiTokens.userId,
      name: apiTokens.name,
      tokenPrefix: apiTokens.tokenPrefix,
      scope: apiTokens.scope,
      environment: apiTokens.environment,
      expiresAt: apiTokens.expiresAt,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
      revokedAt: apiTokens.revokedAt,
    });

  return {
    success: true,
    data: {
      token,
      tokenData: created,
    },
  };
}

export async function getTokens(projectId: string): Promise<{
  success: boolean;
  error?: string;
  data?: APIToken[];
}> {
  const session = await requireSession();
  await assertProjectOwnership(projectId, session.user.id);

  const tokens = await db
    .select({
      id: apiTokens.id,
      projectId: apiTokens.projectId,
      userId: apiTokens.userId,
      name: apiTokens.name,
      tokenPrefix: apiTokens.tokenPrefix,
      scope: apiTokens.scope,
      environment: apiTokens.environment,
      expiresAt: apiTokens.expiresAt,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
      revokedAt: apiTokens.revokedAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.projectId, projectId))
    .orderBy(desc(apiTokens.createdAt));

  return { success: true, data: tokens };
}

export async function revokeToken(input: z.infer<typeof revokeTokenSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(revokeTokenSchema, input);

  const [token] = await db
    .select({ projectId: apiTokens.projectId })
    .from(apiTokens)
    .where(eq(apiTokens.id, parsed.tokenId))
    .limit(1);

  if (!token) {
    return { success: false, error: 'Token tidak ditemukan.' };
  }

  await assertProjectOwnership(token.projectId, session.user.id);

  await db
    .update(apiTokens)
    .set({ revokedAt: new Date() })
    .where(eq(apiTokens.id, parsed.tokenId));

  return { success: true };
}

export async function deleteToken(input: z.infer<typeof deleteTokenSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(deleteTokenSchema, input);

  const [token] = await db
    .select({ projectId: apiTokens.projectId, revokedAt: apiTokens.revokedAt, expiresAt: apiTokens.expiresAt })
    .from(apiTokens)
    .where(eq(apiTokens.id, parsed.tokenId))
    .limit(1);

  if (!token) {
    return { success: false, error: 'Token tidak ditemukan.' };
  }

  // Only allow deletion of revoked/expired tokens
  if (!token.revokedAt && token.expiresAt && new Date(token.expiresAt) > new Date()) {
    return { success: false, error: 'Hanya token yang sudah dicabut atau kedaluwarsa yang bisa dihapus.' };
  }

  await assertProjectOwnership(token.projectId, session.user.id);

  await db.delete(apiTokens).where(eq(apiTokens.id, parsed.tokenId));

  return { success: true };
}

// For CLI usage - validate token and return project info
export async function validateToken(token: string): Promise<{
  valid: boolean;
  projectId?: string;
  scope?: 'read' | 'write';
  environment?: 'development' | 'staging' | 'production';
  error?: string;
}> {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const [found] = await db
    .select({
      id: apiTokens.id,
      projectId: apiTokens.projectId,
      scope: apiTokens.scope,
      environment: apiTokens.environment,
      expiresAt: apiTokens.expiresAt,
      revokedAt: apiTokens.revokedAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.tokenHash, tokenHash))
    .limit(1);

  if (!found) {
    return { valid: false, error: 'Token tidak valid.' };
  }

  if (found.revokedAt) {
    return { valid: false, error: 'Token sudah dicabut.' };
  }

  if (found.expiresAt && new Date(found.expiresAt) < new Date()) {
    return { valid: false, error: 'Token sudah kedaluwarsa.' };
  }

  // Update last used
  await db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, found.id));

  return {
    valid: true,
    projectId: found.projectId,
    scope: found.scope,
    environment: found.environment,
  };
}