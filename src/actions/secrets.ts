'use server';

import { revalidatePath } from 'next/cache';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, projects, secrets, type Environment } from '@/db/schema';
import { decryptSecret, encryptSecret } from '@/lib/encryption';
import { requireSession } from '@/lib/session';

const environmentSchema = z.enum(['development', 'staging', 'production']);

const keyNameSchema = z
  .string()
  .trim()
  .min(1, 'Nama key wajib diisi.')
  .max(120, 'Nama key maksimal 120 karakter.')
  .regex(
    /^[A-Z0-9_]+$/,
    'Nama key harus huruf kapital, angka, dan underscore (mis. OPENAI_API_KEY).'
  );

const createSecretSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  environment: environmentSchema,
  keyName: keyNameSchema,
  value: z.string().trim().min(1, 'Nilai secret tidak boleh kosong.').max(8192),
  description: z.string().trim().max(240).optional().default(''),
});

const updateSecretSchema = z.object({
  secretId: z.string().uuid('Secret ID tidak valid.'),
  keyName: keyNameSchema.optional(),
  value: z.string().trim().min(1).max(8192).optional(),
  description: z.string().trim().max(240).optional(),
});

const secretIdSchema = z.object({
  secretId: z.string().uuid('Secret ID tidak valid.'),
});

const exportEnvSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  environment: environmentSchema,
});

export interface SecretListItem {
  id: string;
  projectId: string;
  environment: Environment;
  keyName: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

async function assertProjectOwnership(projectId: string, userId: string) {
  const [project] = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);

  if (!project) {
    throw new Error('Project tidak ditemukan atau akses ditolak.');
  }
  return project;
}

async function assertSecretOwnership(secretId: string, userId: string) {
  const [row] = await db
    .select({
      secret: secrets,
      projectOwnerId: projects.userId,
    })
    .from(secrets)
    .innerJoin(projects, eq(secrets.projectId, projects.id))
    .where(and(eq(secrets.id, secretId), eq(projects.userId, userId)))
    .limit(1);

  if (!row) {
    throw new Error('Secret tidak ditemukan atau akses ditolak.');
  }
  return row.secret;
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

/**
 * Lists secret metadata only. Never returns encrypted payloads or plaintext values.
 */
export async function getSecrets(projectId: string, environment: Environment): Promise<SecretListItem[]> {
  const session = await requireSession();
  const validProjectId = parseOrThrow(z.string().uuid('Project ID tidak valid.'), projectId);
  const validEnv = parseOrThrow(environmentSchema, environment);

  await assertProjectOwnership(validProjectId, session.user.id);

  return db
    .select({
      id: secrets.id,
      projectId: secrets.projectId,
      environment: secrets.environment,
      keyName: secrets.keyName,
      description: secrets.description,
      createdAt: secrets.createdAt,
      updatedAt: secrets.updatedAt,
    })
    .from(secrets)
    .where(
      and(
        eq(secrets.projectId, validProjectId),
        eq(secrets.environment, validEnv)
      )
    )
    .orderBy(asc(secrets.keyName));
}

export async function createSecret(input: z.infer<typeof createSecretSchema>) {
  const session = await requireSession();
  const parsed = parseOrThrow(createSecretSchema, input);

  await assertProjectOwnership(parsed.projectId, session.user.id);

  const encrypted = encryptSecret(parsed.value);

  let created;
  try {
    created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(secrets)
        .values({
          projectId: parsed.projectId,
          environment: parsed.environment,
          keyName: parsed.keyName,
          encryptedValue: encrypted.encryptedValue,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          wrappedDek: encrypted.wrappedDek,
          dekIv: encrypted.dekIv,
          dekAuthTag: encrypted.dekAuthTag,
          description: parsed.description,
          createdBy: session.user.id,
        })
        .returning({
          id: secrets.id,
          projectId: secrets.projectId,
          environment: secrets.environment,
          keyName: secrets.keyName,
          description: secrets.description,
          createdAt: secrets.createdAt,
          updatedAt: secrets.updatedAt,
        });

      await tx.insert(auditLogs).values({
        userId: session.user.id,
        projectId: row.projectId,
        secretId: row.id,
        secretKeyName: row.keyName,
        environment: row.environment,
        action: 'CREATE_SECRET',
      });

      return row;
    });
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: string }).code === '23505'
    ) {
      throw new Error('Key dengan nama ini sudah ada di environment tersebut.');
    }
    throw err;
  }

  revalidatePath('/dashboard');
  return created;
}

export async function revealSecret(input: z.infer<typeof secretIdSchema>): Promise<{ value: string }> {
  const session = await requireSession();
  const parsed = parseOrThrow(secretIdSchema, input);

  const secret = await assertSecretOwnership(parsed.secretId, session.user.id);

  const value = decryptSecret({
    encryptedValue: secret.encryptedValue,
    iv: secret.iv,
    authTag: secret.authTag,
    wrappedDek: secret.wrappedDek,
    dekIv: secret.dekIv,
    dekAuthTag: secret.dekAuthTag,
  });

  await db.insert(auditLogs).values({
    userId: session.user.id,
    projectId: secret.projectId,
    secretId: secret.id,
    secretKeyName: secret.keyName,
    environment: secret.environment,
    action: 'REVEAL_SECRET',
  });

  return { value };
}

export async function updateSecret(input: z.infer<typeof updateSecretSchema>) {
  const session = await requireSession();
  const parsed = parseOrThrow(updateSecretSchema, input);

  const existing = await assertSecretOwnership(parsed.secretId, session.user.id);

  const updatePatch: Partial<typeof secrets.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (parsed.keyName !== undefined) {
    updatePatch.keyName = parsed.keyName;
  }
  if (parsed.description !== undefined) {
    updatePatch.description = parsed.description;
  }
  if (parsed.value !== undefined) {
    const encrypted = encryptSecret(parsed.value);
    updatePatch.encryptedValue = encrypted.encryptedValue;
    updatePatch.iv = encrypted.iv;
    updatePatch.authTag = encrypted.authTag;
    updatePatch.wrappedDek = encrypted.wrappedDek;
    updatePatch.dekIv = encrypted.dekIv;
    updatePatch.dekAuthTag = encrypted.dekAuthTag;
  }

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(secrets)
      .set(updatePatch)
      .where(eq(secrets.id, existing.id))
      .returning({
        id: secrets.id,
        projectId: secrets.projectId,
        environment: secrets.environment,
        keyName: secrets.keyName,
        description: secrets.description,
        createdAt: secrets.createdAt,
        updatedAt: secrets.updatedAt,
      });

    await tx.insert(auditLogs).values({
      userId: session.user.id,
      projectId: row.projectId,
      secretId: row.id,
      secretKeyName: row.keyName,
      environment: row.environment,
      action: 'UPDATE_SECRET',
      metadata: JSON.stringify({
        rotatedValue: parsed.value !== undefined,
      }),
    });

    return row;
  });

  revalidatePath('/dashboard');
  return updated;
}

export async function deleteSecret(input: z.infer<typeof secretIdSchema>) {
  const session = await requireSession();
  const parsed = parseOrThrow(secretIdSchema, input);

  const existing = await assertSecretOwnership(parsed.secretId, session.user.id);

  await db.transaction(async (tx) => {
    await tx.delete(secrets).where(eq(secrets.id, existing.id));

    await tx.insert(auditLogs).values({
      userId: session.user.id,
      projectId: existing.projectId,
      secretKeyName: existing.keyName,
      environment: existing.environment,
      action: 'DELETE_SECRET',
    });
  });

  revalidatePath('/dashboard');
  return { success: true };
}

export async function exportEnv(input: z.infer<typeof exportEnvSchema>): Promise<{
  filename: string;
  content: string;
  count: number;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(exportEnvSchema, input);

  const project = await assertProjectOwnership(parsed.projectId, session.user.id);

  const rows = await db
    .select()
    .from(secrets)
    .where(
      and(
        eq(secrets.projectId, parsed.projectId),
        eq(secrets.environment, parsed.environment)
      )
    )
    .orderBy(asc(secrets.keyName));

  const lines = [
    `# Project: ${project.name}`,
    `# Environment: ${parsed.environment}`,
    `# Exported at: ${new Date().toISOString()}`,
    '',
  ];

  for (const row of rows) {
    const plain = decryptSecret({
      encryptedValue: row.encryptedValue,
      iv: row.iv,
      authTag: row.authTag,
      wrappedDek: row.wrappedDek,
      dekIv: row.dekIv,
      dekAuthTag: row.dekAuthTag,
    });
    const sanitized = plain.replace(/\r?\n/g, '\\n');
    const needsQuotes = /[\s#"'$]/.test(sanitized);
    lines.push(
      needsQuotes
        ? `${row.keyName}="${sanitized.replace(/"/g, '\\"')}"`
        : `${row.keyName}=${sanitized}`
    );
  }

  await db.insert(auditLogs).values({
    userId: session.user.id,
    projectId: parsed.projectId,
    environment: parsed.environment,
    action: 'EXPORT_ENV',
    metadata: JSON.stringify({ count: rows.length }),
  });

  const safeSlug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return {
    filename: `${safeSlug}.${parsed.environment}.env`,
    content: lines.join('\n') + '\n',
    count: rows.length,
  };
}
