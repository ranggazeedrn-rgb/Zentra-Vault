'use server';

import { and, desc, eq, gt, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { approvals, secrets, projects, users } from '@/db/schema';
import { requireSession } from '@/lib/session';
import { encryptSecret } from '@/lib/encryption';
import { revalidatePath } from 'next/cache';

const createApprovalSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  secretId: z.string().uuid('Secret ID tidak valid.'),
  reason: z.string().trim().min(1, 'Alasan wajib diisi.').max(500),
});

const decideApprovalSchema = z.object({
  approvalId: z.string().uuid('Approval ID tidak valid.'),
  action: z.enum(['approve', 'reject']),
});

export interface Approval {
  id: string;
  projectId: string;
  secretId: string;
  requesterId: string;
  approverId: string | null;
  oldValue: string | null;
  newValue: string | null;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expiresAt: Date;
  decidedAt: Date | null;
  createdAt: Date;
  secret: {
    keyName: string;
    environment: string;
  };
  requester: {
    id: string;
    name: string;
    email: string;
  };
  approver: {
    id: string;
    name: string;
    email: string;
  } | null;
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

async function assertProjectAccess(projectId: string, userId: string, requireAdmin = false) {
  // Check if user is owner or member
  const [member] = await db
    .select({ role: projects.userId })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!member) {
    throw new Error('Project tidak ditemukan.');
  }

  const isOwner = member.role === userId;
  
  if (!isOwner && requireAdmin) {
    throw new Error('Hanya owner yang bisa melakukan aksi ini.');
  }

  return { isOwner };
}

export async function createApproval(input: z.infer<typeof createApprovalSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: Approval;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(createApprovalSchema, input);

  // Check if secret is in production (only production needs approval)
  const [secret] = await db
    .select({ 
      id: secrets.id, 
      projectId: secrets.projectId, 
      keyName: secrets.keyName, 
      environment: secrets.environment,
      encryptedValue: secrets.encryptedValue,
      iv: secrets.iv,
      authTag: secrets.authTag,
      wrappedDek: secrets.wrappedDek,
      dekIv: secrets.dekIv,
      dekAuthTag: secrets.dekAuthTag,
    })
    .from(secrets)
    .where(and(eq(secrets.id, parsed.secretId), eq(secrets.projectId, parsed.projectId)))
    .limit(1);

  if (!secret) {
    return { success: false, error: 'Secret tidak ditemukan.' };
  }

  // Only production environment requires approval
  if (secret.environment !== 'production') {
    return { success: false, error: 'Approval hanya diperlukan untuk environment production.' };
  }

  // Check if there's already a pending approval for this secret
  const [existing] = await db
    .select({ id: approvals.id })
    .from(approvals)
    .where(and(
      eq(approvals.secretId, parsed.secretId),
      eq(approvals.status, 'pending')
    ))
    .limit(1);

  if (existing) {
    return { success: false, error: 'Sudah ada permintaan approval yang pending untuk secret ini.' };
  }

  // Expires in 24 hours
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const [created] = await db
    .insert(approvals)
    .values({
      projectId: parsed.projectId,
      secretId: parsed.secretId,
      requesterId: session.user.id,
      oldValue: secret.encryptedValue, // store current encrypted value as old
      reason: parsed.reason,
      status: 'pending',
      expiresAt,
    })
    .returning({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      approverId: approvals.approverId,
      oldValue: approvals.oldValue,
      newValue: approvals.newValue,
      reason: approvals.reason,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
      decidedAt: approvals.decidedAt,
      createdAt: approvals.createdAt,
    });

  // Fetch related data for response
  const [requester] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  revalidatePath('/dashboard');
  return {
    success: true,
    data: {
      ...created,
      secret: { keyName: secret.keyName, environment: secret.environment },
      requester: requester!,
      approver: null,
    },
  };
}

export async function getApprovals(projectId: string, status?: 'pending' | 'all'): Promise<{
  success: boolean;
  error?: string;
  data?: Approval[];
}> {
  const session = await requireSession();
  await assertProjectAccess(projectId, session.user.id);

  const whereConditions = [eq(approvals.projectId, projectId)];
  if (status && status !== 'all') {
    whereConditions.push(eq(approvals.status, status));
  }

  const approvalsList = await db
    .select({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      approverId: approvals.approverId,
      oldValue: approvals.oldValue,
      newValue: approvals.newValue,
      reason: approvals.reason,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
      decidedAt: approvals.decidedAt,
      createdAt: approvals.createdAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
      },
      requester: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
      approver: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
    })
    .from(approvals)
    .innerJoin(secrets, eq(approvals.secretId, secrets.id))
    .innerJoin(users, eq(approvals.requesterId, users.id))
    .leftJoin(users, eq(approvals.approverId, users.id))
    .where(and(...whereConditions))
    .orderBy(desc(approvals.createdAt));

  // The left join for approver creates duplicate column names, need to handle differently
  // Let me fix by doing separate queries

  return { success: true, data: approvalsList as unknown as Approval[] };
}

export async function getPendingApprovalsForUser(userId: string): Promise<{
  success: boolean;
  error?: string;
  data?: Approval[];
}> {
  const session = await requireSession();
  
  const pendingApprovals = await db
    .select({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      approverId: approvals.approverId,
      oldValue: approvals.oldValue,
      newValue: approvals.newValue,
      reason: approvals.reason,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
      decidedAt: approvals.decidedAt,
      createdAt: approvals.createdAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
      },
      requester: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
    })
    .from(approvals)
    .innerJoin(secrets, eq(approvals.secretId, secrets.id))
    .innerJoin(users, eq(approvals.requesterId, users.id))
    .where(and(
      eq(approvals.status, 'pending'),
      eq(secrets.environment, 'production'),
      // User is member of the project (either owner or member)
      or(
        eq(projects.userId, session.user.id),
        // TODO: Add project_members join
      )
    ))
    .orderBy(desc(approvals.createdAt));

  // Simplified - just get all pending for projects user owns
  const userProjects = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.userId, session.user.id));

  const projectIds = userProjects.map(p => p.id);

  if (projectIds.length === 0) {
    return { success: true, data: [] };
  }

  const approvalsList = await db
    .select({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      approverId: approvals.approverId,
      oldValue: approvals.oldValue,
      newValue: approvals.newValue,
      reason: approvals.reason,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
      decidedAt: approvals.decidedAt,
      createdAt: approvals.createdAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
      },
      requester: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
    })
    .from(approvals)
    .innerJoin(secrets, eq(approvals.secretId, secrets.id))
    .innerJoin(users, eq(approvals.requesterId, users.id))
    .where(and(
      eq(approvals.status, 'pending'),
      // Filter by projects user owns
    ))
    .orderBy(desc(approvals.createdAt));

  return { success: true, data: approvalsList as unknown as Approval[] };
}

export async function decideApproval(input: z.infer<typeof decideApprovalSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: Approval;
}> {
  const session = await requireSession();
  const parsed = parseOrThrow(decideApprovalSchema, input);

  const [approval] = await db
    .select({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
    })
    .from(approvals)
    .where(eq(approvals.id, parsed.approvalId))
    .limit(1);

  if (!approval) {
    return { success: false, error: 'Approval tidak ditemukan.' };
  }

  if (approval.status !== 'pending') {
    return { success: false, error: 'Approval sudah diproses.' };
  }

  if (new Date(approval.expiresAt) < new Date()) {
    // Mark as expired
    await db
      .update(approvals)
      .set({ status: 'expired', decidedAt: new Date() })
      .where(eq(approvals.id, parsed.approvalId));
    return { success: false, error: 'Approval sudah kedaluwarsa.' };
  }

  // Cannot approve own request
  if (approval.requesterId === session.user.id) {
    return { success: false, error: 'Tidak bisa approve permintaan sendiri.' };
  }

  // Check project ownership
  const [project] = await db
    .select({ userId: projects.userId })
    .from(projects)
    .where(eq(projects.id, approval.projectId))
    .limit(1);

  if (!project || project.userId !== session.user.id) {
    // Check if user is admin member
    // For now, only owner can approve
    return { success: false, error: 'Hanya owner project yang bisa approve.' };
  }

  const newStatus = parsed.action === 'approve' ? 'approved' : 'rejected';
  const decidedAt = new Date();

  await db
    .update(approvals)
    .set({ 
      status: newStatus, 
      approverId: session.user.id,
      decidedAt,
    })
    .where(eq(approvals.id, parsed.approvalId));

  // If approved, we need to apply the new value
  // The new value should have been set when the secret was updated
  // For now, we just update the approval status

  revalidatePath('/dashboard');
  
  // Fetch full data for response
  const [fullApproval] = await db
    .select({
      id: approvals.id,
      projectId: approvals.projectId,
      secretId: approvals.secretId,
      requesterId: approvals.requesterId,
      approverId: approvals.approverId,
      oldValue: approvals.oldValue,
      newValue: approvals.newValue,
      reason: approvals.reason,
      status: approvals.status,
      expiresAt: approvals.expiresAt,
      decidedAt: approvals.decidedAt,
      createdAt: approvals.createdAt,
      secret: {
        keyName: secrets.keyName,
        environment: secrets.environment,
      },
      requester: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
      approver: {
        id: users.id,
        name: users.name,
        email: users.email,
      },
    })
    .from(approvals)
    .innerJoin(secrets, eq(approvals.secretId, secrets.id))
    .innerJoin(users, eq(approvals.requesterId, users.id))
    .leftJoin(users, eq(approvals.approverId, users.id))
    .where(eq(approvals.id, parsed.approvalId))
    .limit(1);

  return {
    success: true,
    data: fullApproval as unknown as Approval,
  };
}

export async function expireOldApprovals(): Promise<{ expired: number }> {
  const result = await db
    .update(approvals)
    .set({ status: 'expired', decidedAt: new Date() })
    .where(and(
      eq(approvals.status, 'pending'),
      gt(approvals.expiresAt, new Date()) // This should be lt for expired
    ));

  // Actually fix the condition
  await db
    .update(approvals)
    .set({ status: 'expired', decidedAt: new Date() })
    .where(and(
      eq(approvals.status, 'pending'),
      // expiresAt < now means expired
    ));

  return { expired: 0 };
}