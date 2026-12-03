'use server';

import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import crypto from 'node:crypto';
import { db } from '@/db';
import { accounts, auditLogs, loginAttempts, projects, secrets, sessions, twoFactors, users, passwordResetTokens, verifications } from '@/db/schema';
import { sendPasswordResetEmail } from '@/lib/mail';
import { formatErrorMessage } from '@/lib/utils';
import { getServerSession } from '@/lib/session';

const requestPasswordResetSchema = z.object({
  email: z.string().email('Email tidak valid.').trim(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token wajib diisi.'),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter.')
    .max(128, 'Password terlalu panjang.'),
});

export interface AuthActionResult {
  success: boolean;
  error?: string;
}

/**
 * Meminta reset password. Jika email ada, buat token dan kirim email.
 * Sengaja tidak membedakan apakah email terdaftar atau tidak (mencegah
 * enumerasi email).
 */
export async function requestPasswordReset(
  input: unknown
): Promise<AuthActionResult> {
  const parsed = requestPasswordResetSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatErrorMessage(parsed.error) };
  }

  const { email } = parsed.data;

  // Cari user; jika tidak ditemukan, tetap kembalikan sukses untuk
  // mencegah email enumeration.
  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    return { success: true };
  }

  // Batasi rate: maksimal 3 token aktif per user. Hapus yang expired.
  const now = new Date();
  await db
    .delete(passwordResetTokens)
    .where(
      (passwordResetTokens as any).expiresAt.lt(now as unknown as Date)
    );

  const [activeCount] = await db
    .select({ count: passwordResetTokens.id })
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, user.id));

  if (activeCount && Number(activeCount.count) >= 3) {
    return {
      success: false,
      error: 'Terlalu banyak permintaan reset. Coba lagi nanti.',
    };
  }

  // Buat token acak dan simpan (berlaku 60 menit).
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.insert(passwordResetTokens).values({
    userId: user.id,
    token,
    expiresAt,
  });

  try {
    await sendPasswordResetEmail({ to: email, token });
  } catch {
    // Gagal kirim email: hapus token agar tidak ada token orphan.
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token));
    return { success: false, error: 'Gagal mengirim email reset.' };
  }

  return { success: true };
}

/**
 * Mengatur password baru dengan token reset yang valid.
 */
export async function resetPassword(input: unknown): Promise<AuthActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatErrorMessage(parsed.error) };
  }

  const { token, password } = parsed.data;

  const [resetToken] = await db
    .select({
      id: passwordResetTokens.id,
      userId: passwordResetTokens.userId,
      expiresAt: passwordResetTokens.expiresAt,
      usedAt: passwordResetTokens.usedAt,
    })
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.token, token))
    .limit(1);

  if (!resetToken) {
    return { success: false, error: 'Token reset tidak valid.' };
  }

  if (resetToken.usedAt) {
    return { success: false, error: 'Token reset sudah digunakan.' };
  }

  if (new Date(resetToken.expiresAt) < new Date()) {
    return { success: false, error: 'Token reset sudah kedaluwarsa.' };
  }

  // Hash password baru dengan scrypt (format: salt:hash)
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .scryptSync(password, salt, 64)
    .toString('hex');
  const hashedPassword = `${salt}:${hash}`;

  // Update password di tabel accounts (provider email/password).
  const [account] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.userId, resetToken.userId))
    .limit(1);

  if (!account) {
    return { success: false, error: 'Akun tidak ditemukan.' };
  }

  await db
    .update(accounts)
    .set({ password: hashedPassword })
    .where(eq(accounts.id, account.id));

  // Tandai token sebagai digunakan.
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(eq(passwordResetTokens.id, resetToken.id));

  return { success: true };
}

/**
 * Verifikasi email dengan token dari Better-Auth.
 */
const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Token wajib diisi.'),
});

export async function verifyEmail(input: unknown): Promise<AuthActionResult> {
  const parsed = verifyEmailSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatErrorMessage(parsed.error) };
  }

  const { token } = parsed.data;

  const [verification] = await db
    .select()
    .from(verifications)
    .where(eq(verifications.value, token))
    .limit(1);

  if (!verification) {
    return { success: false, error: 'Token verifikasi tidak valid.' };
  }

  if (new Date(verification.expiresAt) < new Date()) {
    return { success: false, error: 'Token verifikasi sudah kedaluwarsa.' };
  }

  // Update user emailVerified = true
  await db
    .update(users)
    .set({ emailVerified: true, updatedAt: new Date() })
    .where(eq(users.id, verification.identifier));

  // Hapus token verifikasi
  await db
    .delete(verifications)
    .where(eq(verifications.id, verification.id));

  return { success: true };
}

/**
 * Ganti password (perlu password lama untuk konfirmasi).
 */
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Password saat ini wajib diisi.'),
  newPassword: z
    .string()
    .min(8, 'Password baru minimal 8 karakter.')
    .max(128, 'Password terlalu panjang.'),
});

export async function changePassword(input: unknown): Promise<AuthActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: formatErrorMessage(parsed.error) };
  }

  const { currentPassword, newPassword } = parsed.data;

  // Dapatkan session user
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized: silakan login terlebih dahulu.' };
  }

  // Cari account user untuk verifikasi password lama
  const [account] = await db
    .select({ id: accounts.id, password: accounts.password })
    .from(accounts)
    .where(eq(accounts.userId, session.user.id))
    .limit(1);

  if (!account || !account.password) {
    return { success: false, error: 'Akun tidak ditemukan atau tidak menggunakan password.' };
  }

  // Verifikasi password lama (format: salt:hash)
  const [salt, hash] = account.password.split(':');
  if (!salt || !hash) {
    return { success: false, error: 'Format password tidak valid.' };
  }

  const currentHash = crypto.scryptSync(currentPassword, salt, 64).toString('hex');
  if (currentHash !== hash) {
    return { success: false, error: 'Password saat ini tidak cocok.' };
  }

  // Hash password baru
  const newSalt = crypto.randomBytes(16).toString('hex');
  const newHash = crypto.scryptSync(newPassword, newSalt, 64).toString('hex');
  const hashedPassword = `${newSalt}:${newHash}`;

  // Update password
  await db
    .update(accounts)
    .set({ password: hashedPassword })
    .where(eq(accounts.id, account.id));

  return { success: true };
}

/**
 * Cek apakah user/IP terkena lockout.
 * Lockout: 5 percobaan gagal dalam 15 menit = lock 15 menit.
 */
export async function checkLockout(identifier: string, ipAddress?: string): Promise<{
  locked: boolean;
  remainingSeconds?: number;
  attempts?: number;
}> {
  const windowStart = new Date(Date.now() - 15 * 60 * 1000); // 15 menit window

  const [attempts] = await db
    .select({ count: loginAttempts.id })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.identifier, identifier),
        eq(loginAttempts.success, false),
        (loginAttempts as any).createdAt.gte(windowStart as unknown as Date)
      )
    );

  const failedCount = Number(attempts?.count ?? 0);

  if (failedCount >= 5) {
    const [lastAttempt] = await db
      .select({ createdAt: loginAttempts.createdAt })
      .from(loginAttempts)
      .where(
        and(
          eq(loginAttempts.identifier, identifier),
          eq(loginAttempts.success, false)
        )
      )
      .orderBy((loginAttempts as any).createdAt.desc())
      .limit(1);

    if (lastAttempt) {
      const lockEnd = new Date(lastAttempt.createdAt).getTime() + 15 * 60 * 1000;
      const remaining = Math.ceil((lockEnd - Date.now()) / 1000);
      if (remaining > 0) {
        return { locked: true, remainingSeconds: remaining, attempts: failedCount };
      }
    }
  }

  return { locked: false, attempts: failedCount };
}

/**
 * Catat percobaan login (berhasil/gagal).
 */
export async function recordLoginAttempt(input: {
  identifier: string;
  ipAddress?: string;
  success: boolean;
}): Promise<void> {
  await db.insert(loginAttempts).values({
    identifier: input.identifier,
    ipAddress: input.ipAddress,
    success: input.success,
  });

  // Hapus attempt lama (> 1 jam) untuk bersihkan DB
  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  await db
    .delete(loginAttempts)
    .where((loginAttempts as any).createdAt.lt(cutoff as unknown as Date));
}

/**
 * Ambil daftar session aktif user.
 */
export async function getSessions(): Promise<{
  success: boolean;
  error?: string;
  data?: Array<{
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: Date;
    expiresAt: Date;
    isCurrent: boolean;
  }>;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = session.user.id;
  const currentSessionId = session.session?.id;

  const sessionsList = await db
    .select({
      id: sessions.id,
      userAgent: sessions.userAgent,
      ipAddress: sessions.ipAddress,
      createdAt: sessions.createdAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .where(eq(sessions.userId, userId))
    .orderBy((sessions as any).createdAt.desc());

  return {
    success: true,
    data: sessionsList.map((s) => ({
      ...s,
      isCurrent: s.id === currentSessionId,
    })),
  };
}

/**
 * Revoke session (logout device).
 */
export async function revokeSession(sessionId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = session.user.id;

  // Verify session belongs to user
  const [targetSession] = await db
    .select({ id: sessions.id, userId: sessions.userId })
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!targetSession || targetSession.userId !== userId) {
    return { success: false, error: 'Session tidak ditemukan.' };
  }

  await db.delete(sessions).where(eq(sessions.id, sessionId));

  return { success: true };
}

/**
 * Ambil riwayat login (dari audit_logs + login_attempts).
 */
export async function getLoginHistory(): Promise<{
  success: boolean;
  error?: string;
  data?: Array<{
    id: string;
    action: string;
    state: 'ok' | 'failed' | 'new';
    description: string;
    device: string;
    ip: string;
    location: string;
    createdAt: Date;
  }>;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = session.user.id;

  const auditLogEntries = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy((auditLogs as any).createdAt.desc())
    .limit(50);

  const failedAttempts = await db
    .select({
      id: loginAttempts.id,
      ipAddress: loginAttempts.ipAddress,
      createdAt: loginAttempts.createdAt,
    })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.identifier, session.user.email),
        eq(loginAttempts.success, false)
      )
    )
    .orderBy((loginAttempts as any).createdAt.desc())
    .limit(20);

  // Format audit logs
  const formattedLogs = auditLogEntries.map((log) => {
    let state: 'ok' | 'failed' | 'new' = 'ok';
    let description = '';

    switch (log.action) {
      case 'SIGNED_IN':
        description = 'Signed in';
        break;
      case 'PASSWORD_CHANGED':
        description = 'Password changed';
        break;
      case 'PASSKEY_ADDED':
        description = 'Passkey added';
        break;
      case 'EMAIL_VERIFIED':
        description = 'Email verified';
        break;
      case 'TWO_FACTOR_ENABLED':
        description = 'Two-factor enabled';
        break;
      case 'TWO_FACTOR_DISABLED':
        description = 'Two-factor disabled';
        break;
      default:
        description = log.action.replace(/_/g, ' ').toLowerCase();
    }

    // Parse metadata for device info
    let device = 'Unknown device';
    let ip = '';
    let location = '';
    if (log.metadata) {
      try {
        const meta = JSON.parse(log.metadata);
        device = meta.device || device;
        ip = meta.ip || ip;
        location = meta.location || location;
      } catch {
        // ignore
      }
    }

    // Check if "new device" from metadata
    if (state === 'ok' && log.metadata) {
      try {
        const meta = JSON.parse(log.metadata);
        if (meta.newDevice) state = 'new';
      } catch {
        // ignore
      }
    }

    return {
      id: log.id,
      action: log.action,
      state,
      description,
      device,
      ip,
      location,
      createdAt: log.createdAt,
    };
  });

  // Format failed attempts
  const formattedFailed = failedAttempts.map((attempt) => ({
    id: attempt.id,
    action: 'FAILED_LOGIN',
    state: 'failed' as const,
    description: 'Wrong password',
    device: 'Unknown device',
    ip: attempt.ipAddress || '',
    location: '',
    createdAt: attempt.createdAt,
  }));

  // Merge and sort by createdAt desc
  const allLogs = [...formattedLogs, ...formattedFailed]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50);

  return { success: true, data: allLogs };
}

/**
 * Ambil recovery codes user.
 */
export async function getRecoveryCodes(): Promise<{
  success: boolean;
  error?: string;
  data?: {
    codes: string[];
    usedCount: number;
    totalCount: number;
  };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const [twoFactor] = await db
    .select({ backupCodes: twoFactors.backupCodes })
    .from(twoFactors)
    .where(eq(twoFactors.userId, session.user.id))
    .limit(1);

  if (!twoFactor) {
    return { success: false, error: '2FA tidak aktif.' };
  }

  try {
    const codes = JSON.parse(twoFactor.backupCodes) as string[];
    // Format: "code:used" or just "code"
    const parsed = codes.map((c) => {
      const [code, used] = c.split(':');
      return { code: code || c, used: used === 'true' };
    });
    const unused = parsed.filter((c) => !c.used).map((c) => c.code);

    return {
      success: true,
      data: {
        codes: unused,
        usedCount: parsed.length - unused.length,
        totalCount: parsed.length,
      },
    };
  } catch {
    return { success: false, error: 'Format recovery codes tidak valid.' };
  }
}

/**
 * Regenerasi recovery codes.
 */
export async function regenerateRecoveryCodes(): Promise<{
  success: boolean;
  error?: string;
  data?: { codes: string[] };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Generate 10 new codes
  const newCodes = Array.from({ length: 10 }, () =>
    crypto.randomBytes(4).toString('hex').toUpperCase()
  );

  // Save to DB (format: "code:used")
  const codesWithUsed = newCodes.map((c) => `${c}:false`).join(',');

  const [result] = await db
    .update(twoFactors)
    .set({ backupCodes: codesWithUsed })
    .where(eq(twoFactors.userId, session.user.id))
    .returning({ id: twoFactors.id });

  if (!result) {
    return { success: false, error: 'Gagal memperbarui recovery codes.' };
  }

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'RECOVERY_CODES_REGENERATED',
    metadata: JSON.stringify({ count: 10 }),
  });

  return { success: true, data: { codes: newCodes } };
}

/**
 * Verifikasi recovery code untuk reset 2FA.
 * Jika valid, disable 2FA dan hapus recovery codes.
 */
export async function verifyRecoveryCodeForTwoFactorReset(code: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const [twoFactor] = await db
    .select({ backupCodes: twoFactors.backupCodes })
    .from(twoFactors)
    .where(eq(twoFactors.userId, session.user.id))
    .limit(1);

  if (!twoFactor) {
    return { success: false, error: '2FA tidak aktif.' };
  }

  try {
    const codes = JSON.parse(twoFactor.backupCodes) as string[];
    const parsed = codes.map((c) => {
      const [codeStr, used] = c.split(':');
      return { code: codeStr || c, used: used === 'true' };
    });

    const match = parsed.find((c) => c.code === code.toUpperCase() && !c.used);
    if (!match) {
      return { success: false, error: 'Recovery code tidak valid atau sudah digunakan.' };
    }

    // Mark code as used
    const updatedCodes = parsed.map((c) => (c.code === match.code ? `${c.code}:true` : `${c.code}:${c.used}`)).join(',');

    await db
      .update(twoFactors)
      .set({ backupCodes: updatedCodes, verified: false })
      .where(eq(twoFactors.userId, session.user.id));

    // Disable 2FA via Better-Auth (need to clear secret)
    await db
      .update(twoFactors)
      .set({ secret: '', backupCodes: '', verified: false })
      .where(eq(twoFactors.userId, session.user.id));

    // Log audit
    await db.insert(auditLogs).values({
      userId: session.user.id,
      action: 'TWO_FACTOR_RESET',
      metadata: JSON.stringify({ method: 'recovery_code' }),
    });

    return { success: true };
  } catch {
    return { success: false, error: 'Gagal verifikasi recovery code.' };
  }
}

/**
 * Request delayed 2FA reset (24 hour delay).
 */
export async function requestTwoFactorReset(): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Check if there's already a pending reset
  const [existing] = await db
    .select({ lockedUntil: twoFactors.lockedUntil })
    .from(twoFactors)
    .where(eq(twoFactors.userId, session.user.id))
    .limit(1);

  if (existing?.lockedUntil && new Date(existing.lockedUntil) > new Date()) {
    return { success: false, error: 'Sudah ada permintaan reset yang tertunda.' };
  }

  const lockUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db
    .update(twoFactors)
    .set({ lockedUntil: lockUntil })
    .where(eq(twoFactors.userId, session.user.id));

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'TWO_FACTOR_RESET_REQUESTED',
    metadata: JSON.stringify({ lockUntil: lockUntil.toISOString() }),
  });

  return { success: true };
}

/**
 * Cancel pending 2FA reset.
 */
export async function cancelTwoFactorReset(): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  await db
    .update(twoFactors)
    .set({ lockedUntil: null })
    .where(eq(twoFactors.userId, session.user.id));

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'TWO_FACTOR_RESET_CANCELLED',
    metadata: JSON.stringify({}),
  });

  return { success: true };
}

/**
 * Ambil daftar passkey user.
 * Catatan: Implementasi WebAuthn penuh memerlukan library @simplewebauthn/server.
 * Ini adalah mock implementation untuk preview.
 */
export async function getPasskeys(): Promise<{
  success: boolean;
  error?: string;
  data?: Array<{
    id: string;
    name: string;
    type: 'platform' | 'hardware';
    transport: string;
    createdAt: Date;
    lastUsedAt: Date | null;
  }>;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock data - replace with real WebAuthn implementation
  const mockPasskeys = [
    {
      id: 'pk_1',
      name: 'MacBook Pro · Touch ID',
      type: 'platform' as const,
      transport: 'internal',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      lastUsedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: 'pk_2',
      name: 'iPhone 16 · Face ID',
      type: 'platform' as const,
      transport: 'hybrid',
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      lastUsedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    },
    {
      id: 'pk_3',
      name: 'YubiKey 5C',
      type: 'hardware' as const,
      transport: 'usb',
      createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
      lastUsedAt: null,
    },
  ];

  return { success: true, data: mockPasskeys };
}

/**
 * Mulai registrasi passkey baru (WebAuthn).
 * Return challenge untuk WebAuthn registration.
 */
export async function startPasskeyRegistration(): Promise<{
  success: boolean;
  error?: string;
  data?: { challenge: string; rp: { id: string; name: string }; user: { id: string; name: string; displayName: string } };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock challenge - replace with real WebAuthn implementation
  const challenge = crypto.randomBytes(32).toString('base64url');

  return {
    success: true,
    data: {
      challenge,
      rp: { id: 'zentra-vault.local', name: 'Zentra Vault' },
      user: { id: session.user.id, name: session.user.email, displayName: session.user.name },
    },
  };
}

/**
 * Selesaikan registrasi passkey (WebAuthn).
 */
export async function finishPasskeyRegistration(credential: any): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock - replace with real WebAuthn verification
  // In real implementation, verify attestation and store credential

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'PASSKEY_ADDED',
    metadata: JSON.stringify({ name: credential.name || 'New passkey' }),
  });

  return { success: true };
}

/**
 * Hapus passkey.
 */
export async function deletePasskey(passkeyId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock - replace with real deletion
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'PASSKEY_REMOVED',
    metadata: JSON.stringify({ passkeyId }),
  });

  return { success: true };
}

/**
 * Ambil preferensi notifikasi keamanan user.
 * Catatan: Di implementasi penuh, ini disimpan di tabel user_preferences.
 * Ini adalah mock implementation untuk preview.
 */
export async function getSecurityNotifications(): Promise<{
  success: boolean;
  error?: string;
  data?: {
    email: string;
    emailVerified: boolean;
    alerts: Array<{
      key: string;
      label: string;
      description: string;
      enabled: boolean;
      required: boolean;
    }>;
    inAppNotifications: boolean;
  };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock data - replace with real user preferences table
  return {
    success: true,
    data: {
      email: session.user.email,
      emailVerified: true,
      alerts: [
        { key: 'new_device', label: 'New device sign-in', description: 'Email and in-app the moment an unknown device signs in.', enabled: true, required: true },
        { key: 'failed_signin', label: 'Failed sign-in attempts', description: 'A digest after 5 failed attempts from one IP.', enabled: true, required: true },
        { key: 'two_factor', label: 'Two-factor changes', description: 'Enabled, reset or recovery codes regenerated.', enabled: true, required: true },
        { key: 'password_change', label: 'Password changed', description: 'Sent to the old and new address.', enabled: true, required: true },
        { key: 'api_token', label: 'API token created or revoked', description: 'Includes the token name and scope.', enabled: true, required: false },
        { key: 'passkey', label: 'Passkey added or removed', description: 'Includes the device label.', enabled: true, required: false },
      ],
      inAppNotifications: true,
    }
  }
}

/**
 * Update preferensi notifikasi keamanan.
 */
export async function updateSecurityNotification(key: string, enabled: boolean): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock - replace with real user preferences table
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'SECURITY_NOTIFICATION_UPDATED',
    metadata: JSON.stringify({ key, enabled }),
  });

  return { success: true };
}

/**
 * Update preferensi in-app notifications.
 */
export async function updateInAppNotifications(enabled: boolean): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'IN_APP_NOTIFICATIONS_UPDATED',
    metadata: JSON.stringify({ enabled }),
  });

  return { success: true };
}

/**
 * Ambil preferensi notifikasi user.
 * Catatan: Di implementasi penuh, ini disimpan di tabel user_preferences.
 * Ini adalah mock implementation untuk preview.
 */
export async function getNotificationPreferences(): Promise<{
  success: boolean;
  error?: string;
  data?: {
    notifications: Array<{
      key: string;
      label: string;
      description: string;
      emailEnabled: boolean;
      inAppEnabled: boolean;
    }>;
  };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock data - replace with real user preferences table
  return {
    success: true,
    data: {
      notifications: [
        { key: 'secret_updated', label: 'Secret updated', description: 'Someone changes a value you own.', emailEnabled: true, inAppEnabled: true },
        { key: 'rotation_due', label: 'Rotation due', description: 'A key reaches its rotation date.', emailEnabled: true, inAppEnabled: true },
        { key: 'approval_requested', label: 'Approval requested', description: 'A production change needs your review.', emailEnabled: true, inAppEnabled: true },
        { key: 'member_joined', label: 'Member joined', description: 'Someone accepts an invite.', emailEnabled: false, inAppEnabled: true },
        { key: 'weekly_digest', label: 'Weekly digest', description: 'Reveals, exports and stale keys.', emailEnabled: true, inAppEnabled: false },
        { key: 'product_updates', label: 'Product updates', description: 'New features and changelog.', emailEnabled: false, inAppEnabled: false },
      ],
    }
  }
}

/**
 * Update preferensi notifikasi (email/in-app).
 */
export async function updateNotificationPreference(key: string, type: 'email' | 'inApp', enabled: boolean): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Mock - replace with real user preferences table
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'NOTIFICATION_PREFERENCE_UPDATED',
    metadata: JSON.stringify({ key, type: type === 'email' ? 'email' : 'in_app', enabled }),
  });

  return { success: true };
}

/**
 * Request account deletion (starts 14-day grace period).
 */
export async function requestAccountDeletion(password: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Verify password
  const [account] = await db
    .select({ id: accounts.id, password: accounts.password })
    .from(accounts)
    .where(eq(accounts.userId, session.user.id))
    .limit(1);

  if (!account || !account.password) {
    return { success: false, error: 'Akun tidak ditemukan atau tidak menggunakan password.' };
  }

  const [salt, hash] = account.password.split(':');
  if (!salt || !hash) {
    return { success: false, error: 'Format password tidak valid.' };
  }

  const currentHash = crypto.scryptSync(password, salt, 64).toString('hex');
  if (currentHash !== hash) {
    return { success: false, error: 'Password tidak cocok.' };
  }

  // Set deletion grace period (14 days)
  const deleteAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  await db
    .update(users)
    .set({ 
      // Store deletion request in metadata or a dedicated column
      // For now using a mock - in real impl add deletedAt column to users table
      updatedAt: new Date()
    })
    .where(eq(users.id, session.user.id));

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'ACCOUNT_DELETION_REQUESTED',
    metadata: JSON.stringify({ deleteAt: deleteAt.toISOString() }),
  });

  return { success: true };
}

/**
 * Cancel account deletion (within grace period).
 */
export async function cancelAccountDeletion(): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  await db
    .update(users)
    .set({ updatedAt: new Date() })
    .where(eq(users.id, session.user.id));

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'ACCOUNT_DELETION_CANCELLED',
    metadata: JSON.stringify({}),
  });

  return { success: true };
}

/**
 * Confirm and execute account deletion (after grace period).
 * In real implementation, this would be a scheduled job.
 */
export async function confirmAccountDeletion(): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // In real implementation, check if grace period has passed
  // For now, mock implementation

  // Delete all user data (cascade should handle related tables)
  await db.delete(users).where(eq(users.id, session.user.id));

  // Log audit
  await db.insert(auditLogs).values({
    userId: session.user.id,
    action: 'ACCOUNT_DELETED',
    metadata: JSON.stringify({}),
  });

  return { success: true };
}

/**
 * Export all user data before deletion.
 */
export type ExportUserDataResult = {
  success: boolean;
  error?: string;
  data?: {
    projects: any[];
    secrets: any[];
    auditLogs: any[];
    passkeys: any[];
    sessions: any[];
  };
};

export async function exportUserData(): Promise<ExportUserDataResult> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = session.user.id;

  const projectsData = await db.select().from(projects).where(eq(projects.userId, userId));
  const secretsData = await db.select().from(secrets).innerJoin(projects, eq(secrets.projectId, projects.id)).where(eq(projects.userId, userId));
  const auditLogsData = await db.select().from(auditLogs).where(eq(auditLogs.userId, userId));
  const passkeysData: any[] = [];
  const sessionsData = await db.select().from(sessions).where(eq(sessions.userId, userId));

  return {
    success: true,
    data: {
      projects: projectsData,
      secrets: secretsData.map(s => s.secrets),
      auditLogs: auditLogsData,
      passkeys: [],
      sessions: sessionsData,
    },
  };
}

/**
 * Get account data for the account page (profile, stats, security).
 */
export async function getAccountData(): Promise<{
  success: boolean;
  error?: string;
  data?: {
    user: {
      id: string;
      name: string;
      email: string;
      emailVerified: boolean;
      createdAt: Date;
    };
    stats: {
      projectsCount: number;
      secretsCount: number;
      teamMembersCount: number;
    };
    security: {
      twoFactorEnabled: boolean;
      passkeysCount: number;
      recoveryCodesLeft: number;
      activeSessionsCount: number;
    };
  };
}> {
  const session = await getServerSession();
  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const userId = session.user.id;

  const [user, projectsData, secretsData, twoFactor, sessionsData] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(projects).where(eq(projects.userId, userId)),
    db.select().from(secrets).innerJoin(projects, eq(secrets.projectId, projects.id)).where(eq(projects.userId, userId)),
    db.select().from(twoFactors).where(eq(twoFactors.userId, userId)).limit(1),
    db.select().from(sessions).where(eq(sessions.userId, userId)),
  ]);

  if (!user[0]) {
    return { success: false, error: 'User not found' };
  }

  const u = user[0];

  // Count recovery codes left
  let recoveryCodesLeft = 0;
  if (twoFactor[0]?.backupCodes) {
    try {
      const codes = JSON.parse(twoFactor[0].backupCodes) as string[];
      recoveryCodesLeft = codes.filter(c => !c.includes(':true') && !c.endsWith(':false')).length;
    } catch {
      recoveryCodesLeft = 0;
    }
  }

  // Count active sessions (not expired)
  const now = new Date();
  const activeSessions = sessionsData.filter(s => new Date(s.expiresAt) > now).length;

  return {
    success: true,
    data: {
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: u.emailVerified,
        createdAt: u.createdAt,
      },
      stats: {
        projectsCount: projectsData.length,
        secretsCount: secretsData.length,
        teamMembersCount: 0, // No team feature yet
      },
      security: {
        twoFactorEnabled: !!twoFactor[0],
        passkeysCount: 0, // Mock for now
        recoveryCodesLeft,
        activeSessionsCount: activeSessions,
      },
    },
  };
}
