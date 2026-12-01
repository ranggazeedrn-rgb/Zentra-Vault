'use server';

import { revalidatePath } from 'next/cache';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { auditLogs, projects } from '@/db/schema';
import { requireSession } from '@/lib/session';

const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama project minimal 2 karakter.')
    .max(60, 'Nama project maksimal 60 karakter.'),
  description: z.string().trim().max(240).optional().default(''),
});

const deleteProjectSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
});

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'project'}-${suffix}`;
}

export async function getProjects() {
  const session = await requireSession();

  return db
    .select({
      id: projects.id,
      name: projects.name,
      slug: projects.slug,
      description: projects.description,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.userId, session.user.id))
    .orderBy(desc(projects.createdAt));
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

export async function createProject(input: z.infer<typeof createProjectSchema>) {
  const session = await requireSession();
  const parsed = parseOrThrow(createProjectSchema, input);

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(projects)
      .values({
        userId: session.user.id,
        name: parsed.name,
        slug: toSlug(parsed.name),
        description: parsed.description,
      })
      .returning();

    await tx.insert(auditLogs).values({
      userId: session.user.id,
      projectId: row.id,
      action: 'CREATE_PROJECT',
      metadata: JSON.stringify({ name: row.name }),
    });

    return row;
  });

  revalidatePath('/dashboard');
  return created;
}

export async function deleteProject(input: z.infer<typeof deleteProjectSchema>) {
  const session = await requireSession();
  const parsed = parseOrThrow(deleteProjectSchema, input);

  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(projects)
      .where(
        and(
          eq(projects.id, parsed.projectId),
          eq(projects.userId, session.user.id)
        )
      )
      .returning({ id: projects.id, name: projects.name });

    if (!deleted) {
      throw new Error('Project tidak ditemukan atau tidak memiliki akses.');
    }

    await tx.insert(auditLogs).values({
      userId: session.user.id,
      action: 'DELETE_PROJECT',
      metadata: JSON.stringify({ projectId: deleted.id, name: deleted.name }),
    });
  });

  revalidatePath('/dashboard');
  return { success: true };
}
