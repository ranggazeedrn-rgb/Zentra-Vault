'use server';

import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { users, emailChanges } from '@/db/schema';
import { requireSession } from '@/lib/session';
import { verifyPassword } from '@/lib/auth';
import { sendEmail } from '@/lib/mail';
import { revalidatePath } from 'next/cache';

const requestEmailChangeSchema = z.object({
  newEmail: z.string().email('Email tidak valid.').trim().toLowerCase(),
  confirmEmail: z.string().email('Email tidak valid.').trim().toLowerCase(),
  password: z.string().min(1, 'Password wajib diisi.'),
});

const confirmEmailChangeSchema = z.object({
  token: z.string().min(1, 'Token tidak valid.'),
});

export interface EmailChange {
  id: string;
  userId: string;
  oldEmail: string;
  newEmail: string;
  oldToken: string;
  newToken: string;
  oldConfirmedAt: Date | null;
  newConfirmedAt: Date | null;
  completedAt: Date | null;
  status: 'pending' | 'old_confirmed' | 'new_confirmed' | 'completed' | 'expired';
  expiresAt: Date;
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

function generateToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export async function requestEmailChange(input: z.infer<typeof requestEmailChangeSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(requestEmailChangeSchema, input);

  if (parsed.newEmail !== parsed.confirmEmail) {
    return { success: false, error: 'Email tidak cocok.' };
  }

  if (parsed.newEmail === session.user.email) {
    return { success: false, error: 'Email baru harus berbeda dari email saat ini.' };
  }

  // Verify password
  const isValid = await verifyPassword(session.user.id, parsed.password);
  if (!isValid) {
    return { success: false, error: 'Password salah.' };
  }

  // Check if email is already taken
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.newEmail))
    .limit(1);

  if (existingUser) {
    return { success: false, error: 'Email sudah digunakan oleh akun lain.' };
  }

  // Check for existing pending email change
  const [existing] = await db
    .select({ id: emailChanges.id })
    .from(emailChanges)
    .where(and(eq(emailChanges.userId, session.user.id), eq(emailChanges.status, 'pending')))
    .limit(1);

  if (existing) {
    // Delete old pending request
    await db.delete(emailChanges).where(eq(emailChanges.id, existing.id));
  }

  const oldToken = generateToken();
  const newToken = generateToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 60 minutes

  await db.insert(emailChanges).values({
    userId: session.user.id,
    oldEmail: session.user.email,
    newEmail: parsed.newEmail,
    oldToken,
    newToken,
    status: 'pending',
    expiresAt,
  });

  // Send verification emails
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const oldConfirmUrl = `${baseUrl}/email-change/confirm?token=${oldToken}&type=old`;
  const newConfirmUrl = `${baseUrl}/email-change/confirm?token=${newToken}&type=new`;

  // Email to old address
  await sendEmail({
    to: session.user.email,
    subject: 'Confirm email change - Zentra Vault',
    html: `
      <p>Hello ${session.user.name},</p>
      <p>You requested to change your email address to <strong>${parsed.newEmail}</strong>.</p>
      <p>Please confirm this change by clicking the link below:</p>
      <p><a href="${oldConfirmUrl}">Confirm email change</a></p>
      <p>This link expires in 60 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    `,
  });

  // Email to new address
  await sendEmail({
    to: parsed.newEmail,
    subject: 'Verify your new email - Zentra Vault',
    html: `
      <p>Hello,</p>
      <p>Someone requested to change their Zentra Vault account email to this address.</p>
      <p>Please verify this email belongs to you by clicking the link below:</p>
      <p><a href="${newConfirmUrl}">Verify email address</a></p>
      <p>This link expires in 60 minutes.</p>
      <p>If you didn't expect this, please ignore this email.</p>
    `,
  });

  revalidatePath('/account');
  return { success: true };
}

export async function confirmEmailChange(input: z.infer<typeof confirmEmailChangeSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: { status: string; message: string };
}> {
  const parsed = parseOrThrow(confirmEmailChangeSchema, input);

  const [change] = await db
    .select()
    .from(emailChanges)
    .where(eq(emailChanges.oldToken, parsed.token))
    .limit(1);

  if (!change) {
    // Try new token
    const [changeNew] = await db
      .select()
      .from(emailChanges)
      .where(eq(emailChanges.newToken, parsed.token))
      .limit(1);

    if (!changeNew) {
      return { success: false, error: 'Token tidak valid atau sudah kedaluwarsa.' };
    }

    return confirmNewEmail(changeNew);
  }

  return confirmOldEmail(change);
}

async function confirmOldEmail(change: typeof emailChanges.$inferSelect): Promise<{
  success: boolean;
  error?: string;
  data?: { status: string; message: string };
}> {
  if (change.status !== 'pending') {
    return { success: false, error: 'Token sudah digunakan atau kadaluwarsa.' };
  }

  if (new Date(change.expiresAt) < new Date()) {
    await db.update(emailChanges).set({ status: 'expired' }).where(eq(emailChanges.id, change.id));
    return { success: false, error: 'Token sudah kedaluwarsa.' };
  }

  await db
    .update(emailChanges)
    .set({ status: 'old_confirmed', oldConfirmedAt: new Date() })
    .where(eq(emailChanges.id, change.id));

  return { success: true, data: { status: 'old_confirmed', message: 'Email lama dikonfirmasi. Silakan cek email baru untuk konfirmasi.' } };
}

async function confirmNewEmail(change: typeof emailChanges.$inferSelect): Promise<{
  success: boolean;
  error?: string;
  data?: { status: string; message: string };
}> {
  if (change.status !== 'pending' && change.status !== 'old_confirmed') {
    return { success: false, error: 'Token sudah digunakan atau kadaluwarsa.' };
  }

  if (new Date(change.expiresAt) < new Date()) {
    await db.update(emailChanges).set({ status: 'expired' }).where(eq(emailChanges.id, change.id));
    return { success: false, error: 'Token sudah kedaluwarsa.' };
  }

  const newStatus = change.status === 'old_confirmed' ? 'completed' : 'new_confirmed';

  await db
    .update(emailChanges)
    .set({
      status: newStatus,
      newConfirmedAt: new Date(),
      completedAt: newStatus === 'completed' ? new Date() : null,
    })
    .where(eq(emailChanges.id, change.id));

  // If both confirmed, update user email
  if (newStatus === 'completed') {
    await db.update(users).set({ email: change.newEmail, emailVerified: true }).where(eq(users.id, change.userId));
  }

  return {
    success: true,
    data: {
      status: newStatus,
      message: newStatus === 'completed'
        ? 'Email berhasil diubah! Anda bisa login dengan email baru.'
        : 'Email baru dikonfirmasi. Menunggu konfirmasi email lama.',
    },
  };
}

export async function getPendingEmailChange(userId: string): Promise<{
  success: boolean;
  error?: string;
  data?: EmailChange | null;
}> {
  const session = await requireSession();
  
  if (session.user.id !== userId) {
    return { success: false, error: 'Akses ditolak.' };
  }

  const [change] = await db
    .select()
    .from(emailChanges)
    .where(and(eq(emailChanges.userId, userId), eq(emailChanges.status, 'pending')))
    .limit(1);

  return { success: true, data: change || null };
}