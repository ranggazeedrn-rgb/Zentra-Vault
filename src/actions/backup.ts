'use server';

import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { projects, secrets, auditLogs, apiTokens, projectMembers } from '@/db/schema';
import { requireSession } from '@/lib/session';
import { decryptSecret } from '@/lib/encryption';
import { revalidatePath } from 'next/cache';

const createBackupSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  passphrase: z.string().min(12, 'Passphrase minimal 12 karakter.'),
});

const restoreBackupSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  passphrase: z.string().min(12, 'Passphrase minimal 12 karakter.'),
  backupData: z.string().min(1, 'Data backup tidak valid.'),
});

interface BackupData {
  version: number;
  exportedAt: string;
  projects: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    secrets: Array<{
      keyName: string;
      environment: string;
      encryptedValue: string;
      iv: string;
      authTag: string;
      wrappedDek: string;
      dekIv: string;
      dekAuthTag: string;
      description: string | null;
    }>;
    auditLogs: Array<{
      action: string;
      secretKeyName: string | null;
      environment: string | null;
      metadata: string | null;
      createdAt: string;
    }>;
    apiTokens: Array<{
      name: string;
      tokenPrefix: string;
      scope: string;
      environment: string;
      expiresAt: string | null;
      revokedAt: string | null;
      createdAt: string;
    }>;
    members: Array<{
      userId: string;
      role: string;
      productionAccess: boolean;
    }>;
  }>;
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

// Encrypt data with passphrase using AES-256-GCM
function encryptBackup(data: string, passphrase: string): { encrypted: string; iv: string; authTag: string } {
  // Derive key from passphrase using PBKDF2
  const salt = crypto.randomBytes(16);
  const key = crypto.pbkdf2Sync(passphrase, salt, 100000, 32, 'sha256');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  
  // Return salt + iv + authTag + encrypted as base64
  const combined = Buffer.concat([salt, iv, authTag, encrypted]);
  return {
    encrypted: combined.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

// Decrypt backup data with passphrase
function decryptBackup(encryptedData: string, passphrase: string): string {
  const combined = Buffer.from(encryptedData, 'base64');
  const salt = combined.subarray(0, 16);
  const iv = combined.subarray(16, 28);
  const authTag = combined.subarray(28, 44);
  const encrypted = combined.subarray(44);
  
  const key = crypto.pbkdf2Sync(passphrase, salt, 100000, 32, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

export async function createBackup(input: z.infer<typeof createBackupSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { filename: string; content: string };
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(createBackupSchema, input);

  await assertProjectOwnership(parsed.projectId, session.user.id);

  // Fetch all project data
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, parsed.projectId))
    .limit(1);

  if (!project) {
    return { success: false, error: 'Project tidak ditemukan.' };
  }

  const projectSecrets = await db
    .select()
    .from(secrets)
    .where(eq(secrets.projectId, parsed.projectId));

  const projectAuditLogs = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.projectId, parsed.projectId))
    .orderBy(auditLogs.createdAt);

  const projectTokens = await db
    .select()
    .from(apiTokens)
    .where(eq(apiTokens.projectId, parsed.projectId));

  const projectMembersList = await db
    .select()
    .from(projectMembers)
    .where(eq(projectMembers.projectId, parsed.projectId));

  // Build backup data structure
  const backupData: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: [{
      id: project.id,
      name: project.name,
      slug: project.slug,
      description: project.description,
      secrets: projectSecrets.map(s => ({
        keyName: s.keyName,
        environment: s.environment,
        encryptedValue: s.encryptedValue,
        iv: s.iv,
        authTag: s.authTag,
        wrappedDek: s.wrappedDek,
        dekIv: s.dekIv,
        dekAuthTag: s.dekAuthTag,
        description: s.description,
      })),
      auditLogs: projectAuditLogs.map(l => ({
        action: l.action,
        secretKeyName: l.secretKeyName,
        environment: l.environment,
        metadata: l.metadata,
        createdAt: l.createdAt.toISOString(),
      })),
      apiTokens: projectTokens.map(t => ({
        name: t.name,
        tokenPrefix: t.tokenPrefix,
        scope: t.scope,
        environment: t.environment,
        expiresAt: t.expiresAt?.toISOString() || null,
        revokedAt: t.revokedAt?.toISOString() || null,
        createdAt: t.createdAt.toISOString(),
      })),
      members: projectMembersList.map(m => ({
        userId: m.userId,
        role: m.role,
        productionAccess: m.productionAccess,
      })),
    }],
  };

  const jsonString = JSON.stringify(backupData);
  const { encrypted } = encryptBackup(jsonString, parsed.passphrase);

  const filename = `zentra-backup-${new Date().toISOString().split('T')[0]}.enc`;

  // Audit log
  await db.insert(auditLogs).values({
    userId: session.user.id,
    projectId: parsed.projectId,
    action: 'EXPORT_ENV',
    metadata: JSON.stringify({ type: 'full_backup', secretsCount: projectSecrets.length }),
  });

  revalidatePath('/dashboard');
  return {
    success: true,
    data: { filename, content: encrypted },
  };
}

export async function restoreBackup(input: z.infer<typeof restoreBackupSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { projectId: string; secretsRestored: number };
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(restoreBackupSchema, input);

  // Verify project exists and is empty (or user owns it)
  await assertProjectOwnership(parsed.projectId, session.user.id);

  // Check if project has existing secrets
  const existingSecrets = await db
    .select({ count: secrets.id })
    .from(secrets)
    .where(eq(secrets.projectId, parsed.projectId));

  if (existingSecrets.length > 0) {
    return { success: false, error: 'Restore hanya bisa dilakukan ke project kosong. Buat project baru terlebih dahulu.' };
  }

  let backupData: BackupData;
  try {
    const decrypted = decryptBackup(parsed.backupData, parsed.passphrase);
    backupData = JSON.parse(decrypted);
  } catch (err) {
    return { success: false, error: 'Passphrase salah atau file backup rusak.' };
  }

  if (!backupData.projects || backupData.projects.length === 0) {
    return { success: false, error: 'Format backup tidak valid.' };
  }

  const backupProject = backupData.projects[0];
  let secretsRestored = 0;

  // Restore secrets
  for (const secret of backupProject.secrets) {
    await db.insert(secrets).values({
      projectId: parsed.projectId,
      environment: secret.environment as 'development' | 'staging' | 'production',
      keyName: secret.keyName,
      encryptedValue: secret.encryptedValue,
      iv: secret.iv,
      authTag: secret.authTag,
      wrappedDek: secret.wrappedDek,
      dekIv: secret.dekIv,
      dekAuthTag: secret.dekAuthTag,
      description: secret.description,
      createdBy: session.user.id,
    });
    secretsRestored++;
  }

  // Restore audit logs
  for (const log of backupProject.auditLogs) {
    await db.insert(auditLogs).values({
      userId: session.user.id,
      projectId: parsed.projectId,
      action: log.action as any,
      secretKeyName: log.secretKeyName,
      environment: log.environment as any,
      metadata: log.metadata,
      createdAt: new Date(log.createdAt),
    });
  }

  // Restore API tokens (without actual tokens - just metadata)
  for (const token of backupProject.apiTokens) {
    // Generate new token hash for restored token
    const newToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(newToken).digest('hex');
    
    await db.insert(apiTokens).values({
      projectId: parsed.projectId,
      userId: session.user.id,
      name: token.name,
      tokenHash,
      tokenPrefix: token.tokenPrefix,
      scope: token.scope as 'read' | 'write',
      environment: token.environment as 'development' | 'staging' | 'production',
      expiresAt: token.expiresAt ? new Date(token.expiresAt) : null,
      revokedAt: token.revokedAt ? new Date(token.revokedAt) : null,
      createdAt: new Date(token.createdAt),
    });
  }

  // Audit log for restore
  await db.insert(auditLogs).values({
    userId: session.user.id,
    projectId: parsed.projectId,
    action: 'CREATE_PROJECT',
    metadata: JSON.stringify({ type: 'restore', secretsRestored, sourceProject: backupProject.name }),
  });

  revalidatePath('/dashboard');
  return {
    success: true,
    data: { projectId: parsed.projectId, secretsRestored },
  };
}