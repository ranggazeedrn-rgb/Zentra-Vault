'use server';

import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { projectMembers, projects, users } from '@/db/schema';
import { requireSession } from '@/lib/session';

const inviteSchema = z.object({
  projectId: z.string().uuid('Project ID tidak valid.'),
  email: z.string().email('Email tidak valid.').trim(),
  role: z.enum(['admin', 'developer', 'viewer']).default('developer'),
  productionAccess: z.boolean().optional().default(false),
});

const updateMemberSchema = z.object({
  memberId: z.string().uuid('Member ID tidak valid.'),
  role: z.enum(['admin', 'developer', 'viewer']).optional(),
  productionAccess: z.boolean().optional(),
});

const removeMemberSchema = z.object({
  memberId: z.string().uuid('Member ID tidak valid.'),
});

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: 'owner' | 'admin' | 'developer' | 'viewer';
  productionAccess: boolean;
  invitedBy: string | null;
  invitedAt: Date;
  acceptedAt: Date | null;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image: string | null;
  };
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

async function assertProjectAdmin(projectId: string, userId: string) {
  const [member] = await db
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
    .limit(1);

  if (!member || !['owner', 'admin'].includes(member.role)) {
    throw new Error('Akses ditolak. Hanya owner dan admin yang bisa mengelola anggota.');
  }
  return member;
}

export async function getProjectMembers(projectId: string): Promise<ProjectMember[]> {
  const session = await requireSession();
  await assertProjectOwnership(projectId, session.user.id);

  const members = await db
    .select({
      id: projectMembers.id,
      projectId: projectMembers.projectId,
      userId: projectMembers.userId,
      role: projectMembers.role,
      productionAccess: projectMembers.productionAccess,
      invitedBy: projectMembers.invitedBy,
      invitedAt: projectMembers.invitedAt,
      acceptedAt: projectMembers.acceptedAt,
      user: {
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
      },
    })
    .from(projectMembers)
    .innerJoin(users, eq(projectMembers.userId, users.id))
    .where(eq(projectMembers.projectId, projectId))
    .orderBy(projectMembers.invitedAt);

  return members;
}

export async function inviteMember(input: z.infer<typeof inviteSchema>): Promise<{
  success: boolean;
  error?: string;
  data?: ProjectMember;
}> {
  const session = await requireSession();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues.map((i) => i.message).join(', ') };
  }

  await assertProjectAdmin(parsed.data.projectId, session.user.id);

  // Find user by email
  const [targetUser] = await db
    .select({ id: users.id, name: users.name, email: users.email, emailVerified: users.emailVerified, image: users.image })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  if (!targetUser) {
    return { success: false, error: 'User dengan email tersebut tidak ditemukan.' };
  }

  // Check if already a member
  const [existing] = await db
    .select({ id: projectMembers.id })
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, parsed.data.projectId), eq(projectMembers.userId, targetUser.id)))
    .limit(1);

  if (existing) {
    return { success: false, error: 'User sudah menjadi anggota project ini.' };
  }

  // Create invitation (acceptedAt = null means pending)
  const [created] = await db
    .insert(projectMembers)
    .values({
      projectId: parsed.data.projectId,
      userId: targetUser.id,
      role: parsed.data.role,
      productionAccess: parsed.data.productionAccess,
      invitedBy: session.user.id,
      acceptedAt: null, // pending
    })
    .returning({
      id: projectMembers.id,
      projectId: projectMembers.projectId,
      userId: projectMembers.userId,
      role: projectMembers.role,
      productionAccess: projectMembers.productionAccess,
      invitedBy: projectMembers.invitedBy,
      invitedAt: projectMembers.invitedAt,
      acceptedAt: projectMembers.acceptedAt,
    });

  // TODO: Send invitation email

  return {
    success: true,
    data: {
      ...created,
      user: targetUser,
    },
  };
}

export async function updateMember(input: z.infer<typeof updateMemberSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = updateMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues.map((i) => i.message).join(', ') };
  }

  // Get projectId from member
  const [member] = await db
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.id, parsed.data.memberId))
    .limit(1);

  if (!member) {
    return { success: false, error: 'Anggota tidak ditemukan.' };
  }

  await assertProjectAdmin(member.projectId, session.user.id);

  const updateData: Partial<typeof projectMembers.$inferInsert> = {};
  if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
  if (parsed.data.productionAccess !== undefined) updateData.productionAccess = parsed.data.productionAccess;

  await db
    .update(projectMembers)
    .set(updateData)
    .where(eq(projectMembers.id, parsed.data.memberId));

  return { success: true };
}

export async function removeMember(input: z.infer<typeof removeMemberSchema>): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();
  const parsed = removeMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues.map((i) => i.message).join(', ') };
  }

  const [member] = await db
    .select({ projectId: projectMembers.projectId, role: projectMembers.role, userId: projectMembers.userId })
    .from(projectMembers)
    .where(eq(projectMembers.id, parsed.data.memberId))
    .limit(1);

  if (!member) {
    return { success: false, error: 'Anggota tidak ditemukan.' };
  }

  // Cannot remove owner
  if (member.role === 'owner') {
    return { success: false, error: 'Tidak bisa menghapus owner project.' };
  }

  // Cannot remove self unless owner
  if (member.userId === session.user.id) {
    const [owner] = await db
      .select({ id: projectMembers.id })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, member.projectId), eq(projectMembers.role, 'owner')))
      .limit(1);
    if (!owner || owner.id !== parsed.data.memberId) {
      return { success: false, error: 'Tidak bisa menghapus diri sendiri. Mintakan ke owner lain.' };
    }
  }

  await assertProjectAdmin(member.projectId, session.user.id);

  await db.delete(projectMembers).where(eq(projectMembers.id, parsed.data.memberId));

  return { success: true };
}

export async function resendInvitation(memberId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const session = await requireSession();

  const [member] = await db
    .select({ projectId: projectMembers.projectId, acceptedAt: projectMembers.acceptedAt })
    .from(projectMembers)
    .where(eq(projectMembers.id, memberId))
    .limit(1);

  if (!member) {
    return { success: false, error: 'Anggota tidak ditemukan.' };
  }

  if (member.acceptedAt) {
    return { success: false, error: 'Undangan sudah diterima.' };
  }

  await assertProjectAdmin(member.projectId, session.user.id);

  // TODO: Resend invitation email
  // For now, just update invitedAt
  await db
    .update(projectMembers)
    .set({ invitedAt: new Date() })
    .where(eq(projectMembers.id, memberId));

  return { success: true };
}