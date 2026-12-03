'use server';

import { and, desc, eq, isNotNull, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { notifications, secrets, projects, auditLogs } from '@/db/schema';
import { requireSession } from '@/lib/session';
import { revalidatePath } from 'next/cache';

const markAsReadSchema = z.object({
  notificationId: z.string().uuid('Notification ID tidak valid.'),
});

const markAllAsReadSchema = z.object({
  kind: z.enum(['security', 'rotation', 'approval', 'system']).optional(),
});

export interface Notification {
  id: string;
  userId: string;
  kind: 'security' | 'rotation' | 'approval' | 'system';
  title: string;
  message: string;
  metadata: unknown;
  readAt: Date | null;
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

export async function getNotifications(kind?: 'security' | 'rotation' | 'approval' | 'system', limit = 50): Promise<{
  success: boolean;
  error?: string;
  data?: Notification[];
}> {
  const session = await requireSession();

  const whereConditions = [eq(notifications.userId, session.user.id)];
  if (kind) {
    whereConditions.push(eq(notifications.kind, kind));
  }

  const notificationsList = await db
    .select()
    .from(notifications)
    .where(and(...whereConditions))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  return { success: true, data: notificationsList as unknown as Notification[] };
}

export async function getUnreadCount(): Promise<{
  success: boolean;
  error?: string;
  data?: number;
}> {
  const session = await requireSession();

  const [result] = await db
    .select({ count: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.userId, session.user.id), isNull(notifications.readAt)));

  return { success: true, data: result ? 1 : 0 };
}

export async function markAsRead(input: z.infer<typeof markAsReadSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(markAsReadSchema, input);

  const [notification] = await db
    .select({ id: notifications.id, userId: notifications.userId })
    .from(notifications)
    .where(eq(notifications.id, parsed.notificationId))
    .limit(1);

  if (!notification) {
    return { success: false, error: 'Notifikasi tidak ditemukan.' };
  }

  if (notification.userId !== session.user.id) {
    return { success: false, error: 'Akses ditolak.' };
  }

  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(eq(notifications.id, parsed.notificationId));

  revalidatePath('/notifications');
  return { success: true };
}

export async function markAllAsRead(input: z.infer<typeof markAllAsReadSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { count: number };
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(markAllAsReadSchema, input);

  const whereConditions = [eq(notifications.userId, session.user.id), isNull(notifications.readAt)];
  if (parsed.kind) {
    whereConditions.push(eq(notifications.kind, parsed.kind));
  }

  const result = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(...whereConditions));

  revalidatePath('/notifications');
  return { success: true, data: { count: result.rowCount || 0 } };
}

// Helper functions to create notifications from various events
export async function createSecurityNotification(
  userId: string,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    kind: 'security',
    title,
    message,
    metadata: metadata || null,
  });
}

export async function createRotationNotification(
  userId: string,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    kind: 'rotation',
    title,
    message,
    metadata: metadata || null,
  });
}

export async function createApprovalNotification(
  userId: string,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    kind: 'approval',
    title,
    message,
    metadata: metadata || null,
  });
}

export async function createSystemNotification(
  userId: string,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    kind: 'system',
    title,
    message,
    metadata: metadata || null,
  });
}