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

export interface SecretDetail extends SecretListItem {
  createdBy: string;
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

/**
 * Gets a single secret's metadata (without the encrypted value).
 */
export async function getSecret(secretId: string): Promise<SecretDetail | null> {
  const session = await requireSession();
  const parsed = parseOrThrow(z.string().uuid('Secret ID tidak valid.'), secretId);

  const secret = await assertSecretOwnership(parsed, session.user.id);

  return {
    id: secret.id,
    projectId: secret.projectId,
    environment: secret.environment,
    keyName: secret.keyName,
    description: secret.description,
    createdAt: secret.createdAt,
    updatedAt: secret.updatedAt,
    createdBy: secret.createdBy,
  };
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

const importSecretSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  environment: environmentSchema,
  secrets: z.array(
    z.object({
      keyName: keyNameSchema,
      value: z.string().trim().min(1, 'Nilai secret tidak boleh kosong.').max(8192),
      description: z.string().trim().max(240).optional().default(''),
    })
  ).min(1, 'Minimal 1 secret untuk diimpor.'),
  skipExisting: z.boolean().optional().default(false),
});

export interface ImportResult {
  imported: number;
  skipped: number;
  failed: Array<{ keyName: string; error: string }>;
}

export async function importSecrets(input: z.infer<typeof importSecretSchema>): Promise<ImportResult> {
  const session = await requireSession();
  const parsed = parseOrThrow(importSecretSchema, input);

  await assertProjectOwnership(parsed.projectId, session.user.id);

  const results: ImportResult = {
    imported: 0,
    skipped: 0,
    failed: [],
  };

  for (const secret of parsed.secrets) {
    try {
      // Check if secret already exists
      const existing = await db
        .select({ id: secrets.id })
        .from(secrets)
        .where(
          and(
            eq(secrets.projectId, parsed.projectId),
            eq(secrets.environment, parsed.environment),
            eq(secrets.keyName, secret.keyName)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        if (parsed.skipExisting) {
          results.skipped++;
          continue;
        }
        // Update existing
        const encrypted = encryptSecret(secret.value);
        await db
          .update(secrets)
          .set({
            encryptedValue: encrypted.encryptedValue,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            wrappedDek: encrypted.wrappedDek,
            dekIv: encrypted.dekIv,
            dekAuthTag: encrypted.dekAuthTag,
            description: secret.description,
            updatedAt: new Date(),
          })
          .where(eq(secrets.id, existing[0].id));

        await db.insert(auditLogs).values({
          userId: session.user.id,
          projectId: parsed.projectId,
          secretId: existing[0].id,
          secretKeyName: secret.keyName,
          environment: parsed.environment,
          action: 'UPDATE_SECRET',
          metadata: JSON.stringify({ imported: true }),
        });

        results.imported++;
      } else {
        // Create new
        const encrypted = encryptSecret(secret.value);
        const [created] = await db
          .insert(secrets)
          .values({
            projectId: parsed.projectId,
            environment: parsed.environment,
            keyName: secret.keyName,
            encryptedValue: encrypted.encryptedValue,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            wrappedDek: encrypted.wrappedDek,
            dekIv: encrypted.dekIv,
            dekAuthTag: encrypted.dekAuthTag,
            description: secret.description,
            createdBy: session.user.id,
          })
          .returning({ id: secrets.id });

        await db.insert(auditLogs).values({
          userId: session.user.id,
          projectId: parsed.projectId,
          secretId: created.id,
          secretKeyName: secret.keyName,
          environment: parsed.environment,
          action: 'CREATE_SECRET',
          metadata: JSON.stringify({ imported: true }),
        });

        results.imported++;
      }
    } catch (err) {
      results.failed.push({
        keyName: secret.keyName,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  revalidatePath('/dashboard');
  return results;
}

export interface CompareResult {
  keyName: string;
  sourceValue: string | null;
  targetValue: string | null;
  state: 'source-only' | 'target-only' | 'differs' | 'synced';
}

export async function compareEnvironments(
  projectId: string,
  sourceEnv: Environment,
  targetEnv: Environment
): Promise<CompareResult[]> {
  const session = await requireSession();
  await assertProjectOwnership(projectId, session.user.id);

  const [sourceSecrets, targetSecrets] = await Promise.all([
    db
      .select({
        id: secrets.id,
        keyName: secrets.keyName,
        encryptedValue: secrets.encryptedValue,
        iv: secrets.iv,
        authTag: secrets.authTag,
        wrappedDek: secrets.wrappedDek,
        dekIv: secrets.dekIv,
        dekAuthTag: secrets.dekAuthTag,
      })
      .from(secrets)
      .where(and(eq(secrets.projectId, projectId), eq(secrets.environment, sourceEnv)))
      .orderBy(asc(secrets.keyName)),
    db
      .select({
        id: secrets.id,
        keyName: secrets.keyName,
        encryptedValue: secrets.encryptedValue,
        iv: secrets.iv,
        authTag: secrets.authTag,
        wrappedDek: secrets.wrappedDek,
        dekIv: secrets.dekIv,
        dekAuthTag: secrets.dekAuthTag,
      })
      .from(secrets)
      .where(and(eq(secrets.projectId, projectId), eq(secrets.environment, targetEnv)))
      .orderBy(asc(secrets.keyName)),
  ]);

  const sourceMap = new Map(sourceSecrets.map((s) => [s.keyName, s]));
  const targetMap = new Map(targetSecrets.map((s) => [s.keyName, s]));

  const allKeys = new Set([...sourceMap.keys(), ...targetMap.keys()]);
  const results: CompareResult[] = [];

  for (const keyName of allKeys) {
    const source = sourceMap.get(keyName);
    const target = targetMap.get(keyName);

    if (source && !target) {
      const value = decryptSecret({
        encryptedValue: source.encryptedValue,
        iv: source.iv,
        authTag: source.authTag,
        wrappedDek: source.wrappedDek,
        dekIv: source.dekIv,
        dekAuthTag: source.dekAuthTag,
      });
      results.push({ keyName, sourceValue: value, targetValue: null, state: 'source-only' });
    } else if (!source && target) {
      const value = decryptSecret({
        encryptedValue: target.encryptedValue,
        iv: target.iv,
        authTag: target.authTag,
        wrappedDek: target.wrappedDek,
        dekIv: target.dekIv,
        dekAuthTag: target.dekAuthTag,
      });
      results.push({ keyName, sourceValue: null, targetValue: value, state: 'target-only' });
    } else if (source && target) {
      const sourceValue = decryptSecret({
        encryptedValue: source.encryptedValue,
        iv: source.iv,
        authTag: source.authTag,
        wrappedDek: source.wrappedDek,
        dekIv: source.dekIv,
        dekAuthTag: source.dekAuthTag,
      });
      const targetValue = decryptSecret({
        encryptedValue: target.encryptedValue,
        iv: target.iv,
        authTag: target.authTag,
        wrappedDek: target.wrappedDek,
        dekIv: target.dekIv,
        dekAuthTag: target.dekAuthTag,
      });
      if (sourceValue === targetValue) {
        results.push({ keyName, sourceValue, targetValue, state: 'synced' });
      } else {
        results.push({ keyName, sourceValue, targetValue, state: 'differs' });
      }
    }
  }

  return results;
}

export async function copySecretToEnvironment(
  projectId: string,
  keyName: string,
  sourceEnv: Environment,
  targetEnv: Environment
): Promise<{ success: boolean; error?: string }> {
  const session = await requireSession();
  await assertProjectOwnership(projectId, session.user.id);

  const [source] = await db
    .select()
    .from(secrets)
    .where(and(eq(secrets.projectId, projectId), eq(secrets.environment, sourceEnv), eq(secrets.keyName, keyName)))
    .limit(1);

  if (!source) {
    return { success: false, error: 'Source secret not found' };
  }

  // Check if target exists
  const [existing] = await db
    .select({ id: secrets.id })
    .from(secrets)
    .where(and(eq(secrets.projectId, projectId), eq(secrets.environment, targetEnv), eq(secrets.keyName, keyName)))
    .limit(1);

  if (existing) {
    // Update existing
    await db
      .update(secrets)
      .set({
        encryptedValue: source.encryptedValue,
        iv: source.iv,
        authTag: source.authTag,
        wrappedDek: source.wrappedDek,
        dekIv: source.dekIv,
        dekAuthTag: source.dekAuthTag,
        description: source.description,
        updatedAt: new Date(),
      })
      .where(eq(secrets.id, existing.id));

    await db.insert(auditLogs).values({
      userId: session.user.id,
      projectId,
      secretId: existing.id,
      secretKeyName: keyName,
      environment: targetEnv,
      action: 'UPDATE_SECRET',
      metadata: JSON.stringify({ copiedFrom: sourceEnv, copiedTo: targetEnv }),
    });
  } else {
    // Create new
    const [created] = await db
      .insert(secrets)
      .values({
        projectId,
        environment: targetEnv,
        keyName,
        encryptedValue: source.encryptedValue,
        iv: source.iv,
        authTag: source.authTag,
        wrappedDek: source.wrappedDek,
        dekIv: source.dekIv,
        dekAuthTag: source.dekAuthTag,
        description: source.description,
        createdBy: session.user.id,
      })
      .returning({ id: secrets.id });

    await db.insert(auditLogs).values({
      userId: session.user.id,
      projectId,
      secretId: created.id,
      secretKeyName: keyName,
      environment: targetEnv,
      action: 'CREATE_SECRET',
      metadata: JSON.stringify({ copiedFrom: sourceEnv, copiedTo: targetEnv }),
    });
  }

  revalidatePath('/dashboard');
  return { success: true };
}

const cloneEnvironmentSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  sourceEnv: environmentSchema,
  targetEnv: environmentSchema,
  copyValues: z.boolean().optional().default(false),
});

export interface CloneResult {
  created: number;
  skipped: number;
}

export async function cloneEnvironment(input: z.infer<typeof cloneEnvironmentSchema>): Promise<CloneResult> {
  const session = await requireSession();
  const parsed = parseOrThrow(cloneEnvironmentSchema, input);

  if (parsed.sourceEnv === parsed.targetEnv) {
    throw new Error('Source and target environments must be different.');
  }

  await assertProjectOwnership(parsed.projectId, session.user.id);

  const sourceSecrets = await db
    .select()
    .from(secrets)
    .where(
      and(
        eq(secrets.projectId, parsed.projectId),
        eq(secrets.environment, parsed.sourceEnv)
      )
    );

  const existingTargetKeys = await db
    .select({ keyName: secrets.keyName })
    .from(secrets)
    .where(
      and(
        eq(secrets.projectId, parsed.projectId),
        eq(secrets.environment, parsed.targetEnv)
      )
    );

  const existingKeysSet = new Set(existingTargetKeys.map((s) => s.keyName));
  const toCreate = sourceSecrets.filter((s) => !existingKeysSet.has(s.keyName));

  let created = 0;
  let skipped = 0;

  for (const source of toCreate) {
    if (parsed.copyValues) {
      // Copy encrypted value directly
      const [createdSecret] = await db
        .insert(secrets)
        .values({
          projectId: parsed.projectId,
          environment: parsed.targetEnv,
          keyName: source.keyName,
          encryptedValue: source.encryptedValue,
          iv: source.iv,
          authTag: source.authTag,
          wrappedDek: source.wrappedDek,
          dekIv: source.dekIv,
          dekAuthTag: source.dekAuthTag,
          description: source.description,
          createdBy: session.user.id,
        })
        .returning({ id: secrets.id });

      await db.insert(auditLogs).values({
        userId: session.user.id,
        projectId: parsed.projectId,
        secretId: createdSecret.id,
        secretKeyName: source.keyName,
        environment: parsed.targetEnv,
        action: 'CREATE_SECRET',
        metadata: JSON.stringify({ clonedFrom: parsed.sourceEnv, copiedValues: true }),
      });
      created++;
    } else {
      // Create with empty placeholder value
      const emptyEncrypted = encryptSecret('');
      const [createdSecret] = await db
        .insert(secrets)
        .values({
          projectId: parsed.projectId,
          environment: parsed.targetEnv,
          keyName: source.keyName,
          encryptedValue: emptyEncrypted.encryptedValue,
          iv: emptyEncrypted.iv,
          authTag: emptyEncrypted.authTag,
          wrappedDek: emptyEncrypted.wrappedDek,
          dekIv: emptyEncrypted.dekIv,
          dekAuthTag: emptyEncrypted.dekAuthTag,
          description: source.description,
          createdBy: session.user.id,
        })
        .returning({ id: secrets.id });

      await db.insert(auditLogs).values({
        userId: session.user.id,
        projectId: parsed.projectId,
        secretId: createdSecret.id,
        secretKeyName: source.keyName,
        environment: parsed.targetEnv,
        action: 'CREATE_SECRET',
        metadata: JSON.stringify({ clonedFrom: parsed.sourceEnv, copiedValues: false }),
      });
      created++;
    }
  }

  skipped = sourceSecrets.length - toCreate.length;

  revalidatePath('/dashboard');
  return { created, skipped };
}
