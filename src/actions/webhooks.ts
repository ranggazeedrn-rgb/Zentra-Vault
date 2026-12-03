'use server';

import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { webhooks, webhookDeliveries, projects } from '@/db/schema';
import { requireSession } from '@/lib/session';
import { revalidatePath } from 'next/cache';

const createWebhookSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  url: z.string().url('URL tidak valid.'),
  events: z.array(z.string()).min(1, 'Pilih minimal satu event.'),
});

const updateWebhookSchema = z.object({
  webhookId: z.string().uuid('Webhook ID tidak valid.'),
  url: z.string().url('URL tidak valid.').optional(),
  events: z.array(z.string()).min(1, 'Pilih minimal satu event.').optional(),
  status: z.enum(['active', 'disabled', 'failing']).optional(),
});

const deleteWebhookSchema = z.object({
  webhookId: z.string().uuid('Webhook ID tidak valid.'),
});

export interface Webhook {
  id: string;
  projectId: string;
  userId: string;
  url: string;
  secret: string;
  events: string[];
  status: 'active' | 'disabled' | 'failing';
  failureCount: number;
  lastDeliveryAt: Date | null;
  lastDeliveryStatus: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  secretKeyName: string | null;
  environment: string | null;
  url: string;
  payload: unknown;
  responseStatus: number | null;
  responseBody: string | null;
  durationMs: number | null;
  status: 'pending' | 'success' | 'failed' | 'retrying';
  error: string | null;
  attempt: number;
  createdAt: Date;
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

function generateSecret(): string {
  return crypto.randomBytes(32).toString('hex');
}

async function assertProjectAccess(projectId: string, userId: string) {
  const [project] = await db
    .select({ id: projects.id, userId: projects.userId })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project) {
    throw new Error('Project tidak ditemukan.');
  }

  if (project.userId !== userId) {
    throw new Error('Akses ditolak.');
  }

  return project;
}

export async function createWebhook(input: z.infer<typeof createWebhookSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: Webhook;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(createWebhookSchema, input);

  await assertProjectAccess(parsed.projectId, session.user.id);

  const secret = generateSecret();

  const [created] = await db
    .insert(webhooks)
    .values({
      projectId: parsed.projectId,
      userId: session.user.id,
      url: parsed.url,
      secret,
      events: parsed.events as ('secret.created' | 'secret.updated' | 'secret.deleted' | 'secret.revealed' | 'project.created' | 'project.deleted')[],
      status: 'active',
    })
    .returning();

  revalidatePath('/dashboard');
  return { success: true, data: created as unknown as Webhook };
}

export async function getWebhooks(projectId: string): Promise<{
  success: boolean;
  error?: string;
  data?: Webhook[];
}> {
  const session = await requireSession();
  await assertProjectAccess(projectId, session.user.id);

  const webhooksList = await db
    .select()
    .from(webhooks)
    .where(eq(webhooks.projectId, projectId))
    .orderBy(desc(webhooks.createdAt));

  return { success: true, data: webhooksList as unknown as Webhook[] };
}

export async function updateWebhook(input: z.infer<typeof updateWebhookSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: Webhook;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(updateWebhookSchema, input);

  const [webhook] = await db
    .select({ projectId: webhooks.projectId })
    .from(webhooks)
    .where(eq(webhooks.id, parsed.webhookId))
    .limit(1);

  if (!webhook) {
    return { success: false, error: 'Webhook tidak ditemukan.' };
  }

  await assertProjectAccess(webhook.projectId, session.user.id);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.url !== undefined) updateData.url = parsed.url;
  if (parsed.events !== undefined) {
    updateData.events = parsed.events as ('secret.created' | 'secret.updated' | 'secret.deleted' | 'secret.revealed' | 'project.created' | 'project.deleted')[];
  }
  if (parsed.status !== undefined) updateData.status = parsed.status;

  const [updated] = await db
    .update(webhooks)
    .set(updateData)
    .where(eq(webhooks.id, parsed.webhookId))
    .returning();

  revalidatePath('/dashboard');
  return { success: true, data: updated as unknown as Webhook };
}

export async function deleteWebhook(input: z.infer<typeof deleteWebhookSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(deleteWebhookSchema, input);

  const [webhook] = await db
    .select({ projectId: webhooks.projectId })
    .from(webhooks)
    .where(eq(webhooks.id, parsed.webhookId))
    .limit(1);

  if (!webhook) {
    return { success: false, error: 'Webhook tidak ditemukan.' };
  }

  await assertProjectAccess(webhook.projectId, session.user.id);

  await db.delete(webhooks).where(eq(webhooks.id, parsed.webhookId));

  revalidatePath('/dashboard');
  return { success: true };
}

export async function getWebhookDeliveries(webhookId: string, limit = 50): Promise<{
  success: boolean;
  error?: string;
  data?: WebhookDelivery[];
}> {
  const session = await requireSession();

  const [webhook] = await db
    .select({ projectId: webhooks.projectId })
    .from(webhooks)
    .where(eq(webhooks.id, webhookId))
    .limit(1);

  if (!webhook) {
    return { success: false, error: 'Webhook tidak ditemukan.' };
  }

  await assertProjectAccess(webhook.projectId, session.user.id);

  const deliveries = await db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.webhookId, webhookId))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(limit);

  return { success: true, data: deliveries as unknown as WebhookDelivery[] };
}

// Helper to create a delivery record
export async function createWebhookDelivery(
  webhookId: string,
  event: string,
  secretKeyName: string | null,
  environment: string | null,
  payload: unknown
): Promise<string> {
  const [webhook] = await db
    .select({ url: webhooks.url })
    .from(webhooks)
    .where(eq(webhooks.id, webhookId))
    .limit(1);

  if (!webhook) return '';

  const [delivery] = await db
    .insert(webhookDeliveries)
    .values({
      webhookId,
      event: event as 'secret.created' | 'secret.updated' | 'secret.deleted' | 'secret.revealed' | 'project.created' | 'project.deleted',
      secretKeyName,
      environment,
      url: webhook.url,
      payload,
      status: 'pending',
      attempt: 1,
    })
    .returning({ id: webhookDeliveries.id });

  return delivery?.id || '';
}

// Helper to update delivery status
export async function updateWebhookDelivery(
  deliveryId: string,
  status: 'success' | 'failed' | 'retrying',
  responseStatus?: number,
  responseBody?: string,
  durationMs?: number,
  error?: string
): Promise<void> {
  await db
    .update(webhookDeliveries)
    .set({
      status,
      responseStatus,
      responseBody,
      durationMs,
      error,
    })
    .where(eq(webhookDeliveries.id, deliveryId));
}