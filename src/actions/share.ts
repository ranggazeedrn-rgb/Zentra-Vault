'use server';

import { and, desc, eq, gt, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { secrets, shareLinks, projects } from '@/db/schema';
import { requireSession } from '@/lib/session';

const createShareLinkSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  secretId: z.string().uuid('Secret ID tidak valid.'),
  expiresInHours: z.number().int().positive().max(168).default(24), // max 7 days
  maxViews: z.number().int().positive().max(100).optional().default(1),
  requireSignIn: z.boolean().optional().default(true),
});

const revokeShareLinkSchema = z.object({
  linkId: z.string().uuid('Link ID tidak valid.'),
});

export interface ShareLink {
  id: string;
  projectId: string;
  secretId: string;
  token: string;
  maxViews: number;
  viewCount: number;
  requireSignIn: boolean;
  expiresAt: Date;
  createdAt: Date;
  revokedAt: Date | null;
  secret: {
    keyName: string;
    environment: string;
  };
}

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(
      result.error.issues.map((i) => i.message).filter(Boolean).join(', ') || 'Input tidak valid.'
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

export async function createShareLink(input: z.infer<typeof createShareLinkSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { link: string; shareLink: ShareLink };
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(createShareLinkSchema, input);

  await assertProjectOwnership(parsed.projectId, session.user.id);

  // Verify secret exists and belongs to project
  const [secret] = await db
    .select({ id: secrets.id, keyName: secrets.keyName, environment: secrets.environment })
    .from(secrets)
    .where(and(eq(secrets.id, parsed.secretId), eq(secrets.projectId, parsed.projectId)))
    .limit(1);

  if (!secret) {
    return { success: false, error: 'Secret tidak ditemukan.' };
  }

  // Generate random token for the share link
  const token = crypto.randomBytes(16).toString('base64url');
  const expiresAt = new Date(Date.now() + (parsed.expiresInHours ?? 24) * 60 * 60 * 1000);

  const [created] = await db
    .insert(shareLinks)
    .values({
      projectId: parsed.projectId,
      secretId: parsed.secretId,
      token,
      maxViews: parsed.maxViews,
      requireSignIn: parsed.requireSignIn,
      expiresAt,
    })
    .returning({
      id: shareLinks.id,
      projectId: shareLinks.projectId,
      secretId: shareLinks.secretId,
      token: shareLinks.token,
      maxViews: shareLinks.maxViews,
      viewCount: shareLinks.viewCount,
      requireSignIn: shareLinks.requireSignIn,
      expiresAt: shareLinks.expiresAt,
      createdAt: shareLinks.createdAt,
      revokedAt: shareLinks.revokedAt,
    });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const shareUrl = `${baseUrl}/s/${token}`;

  return {
    success: true,
    data: {
      link: shareUrl,
      shareLink: {
        ...created,
        secret: { keyName: secret.keyName, environment: secret.environment },
      },
    },
  };
}

export async function getShareLinks(projectId: string): Promise<{
  success: boolean;
  error?: string;
  data?: ShareLink[];
}> {
  const session = await requireSession();
  await assertProjectOwnership(projectId, session.user.id);

  const links = await db
    .select({
      id: shareLinks.id,
      projectId: shareLinks.projectId,
      secretId: shareLinks.secretId,
      token: shareLinks.token,
      maxViews: shareLinks.maxViews,
      viewCount: shareLinks.viewCount,
      requireSignIn: shareLinks.requireSignIn,
      expiresAt: shareLinks.expiresAt,
      createdAt: shareLinks.createdAt,
      revokedAt: shareLinks.revokedAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
      },
    })
    .from(shareLinks)
    .innerJoin(secrets, eq(shareLinks.secretId, secrets.id))
    .where(eq(shareLinks.projectId, projectId))
    .orderBy(desc(shareLinks.createdAt));

  return { success: true, data: links };
}

export async function revokeShareLink(input: z.infer<typeof revokeShareLinkSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(revokeShareLinkSchema, input);

  const [link] = await db
    .select({ projectId: shareLinks.projectId })
    .from(shareLinks)
    .where(eq(shareLinks.id, parsed.linkId))
    .limit(1);

  if (!link) {
    return { success: false, error: 'Link tidak ditemukan.' };
  }

  await assertProjectOwnership(link.projectId, session.user.id);

  await db
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(eq(shareLinks.id, parsed.linkId));

  return { success: true };
}

// Public access - no auth required, used by the share page
export async function getShareLinkByToken(token: string): Promise<{
  valid: boolean;
  error?: string;
  data?: {
    link: ShareLink;
    secretValue: string;
    projectName: string;
  };
}> {
  const [link] = await db
    .select({
      id: shareLinks.id,
      projectId: shareLinks.projectId,
      secretId: shareLinks.secretId,
      token: shareLinks.token,
      maxViews: shareLinks.maxViews,
      viewCount: shareLinks.viewCount,
      requireSignIn: shareLinks.requireSignIn,
      expiresAt: shareLinks.expiresAt,
      createdAt: shareLinks.createdAt,
      revokedAt: shareLinks.revokedAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
        encryptedValue: secrets.encryptedValue,
        iv: secrets.iv,
        authTag: secrets.authTag,
        wrappedDek: secrets.wrappedDek,
        dekIv: secrets.dekIv,
        dekAuthTag: secrets.dekAuthTag,
      },
      projectName: projects.name,
    })
    .from(shareLinks)
    .innerJoin(secrets, eq(shareLinks.secretId, secrets.id))
    .innerJoin(projects, eq(shareLinks.projectId, projects.id))
    .where(eq(shareLinks.token, token))
    .limit(1);

  if (!link) {
    return { valid: false, error: 'Link tidak valid atau sudah dihapus.' };
  }

  // Check if revoked
  if (link.revokedAt) {
    return { valid: false, error: 'Link sudah dicabut.' };
  }

  // Check if expired
  if (new Date(link.expiresAt) < new Date()) {
    return { valid: false, error: 'Link sudah kedaluwarsa.' };
  }

  // Check view count
  if (link.viewCount >= link.maxViews) {
    return { valid: false, error: 'Link sudah mencapai batas tampilan.' };
  }

  // Import decryption function
  const { decryptSecret } = await import('@/lib/encryption');
  const secretValue = decryptSecret({
    encryptedValue: link.secret.encryptedValue,
    iv: link.secret.iv,
    authTag: link.secret.authTag,
    wrappedDek: link.secret.wrappedDek,
    dekIv: link.secret.dekIv,
    dekAuthTag: link.secret.dekAuthTag,
  });

  // Increment view count
  await db
    .update(shareLinks)
    .set({ viewCount: link.viewCount + 1 })
    .where(eq(shareLinks.id, link.id));

  return {
    valid: true,
    data: {
      link: {
        id: link.id,
        projectId: link.projectId,
        secretId: link.secretId,
        token: link.token,
        maxViews: link.maxViews,
        viewCount: link.viewCount + 1,
        requireSignIn: link.requireSignIn,
        expiresAt: link.expiresAt,
        createdAt: link.createdAt,
        revokedAt: link.revokedAt,
        secret: { keyName: link.secret.keyName, environment: link.secret.environment },
      },
      secretValue,
      projectName: link.projectName,
    },
  };
}