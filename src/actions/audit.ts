'use server';

import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { auditLogs, projects } from '@/db/schema';
import { requireSession } from '@/lib/session';

export async function getAuditLogs(limit = 50) {
  const session = await requireSession();
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  return db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      secretKeyName: auditLogs.secretKeyName,
      environment: auditLogs.environment,
      metadata: auditLogs.metadata,
      createdAt: auditLogs.createdAt,
      projectName: projects.name,
      secretId: auditLogs.secretId,
      projectId: auditLogs.projectId,
    })
    .from(auditLogs)
    .leftJoin(projects, eq(auditLogs.projectId, projects.id))
    .where(eq(auditLogs.userId, session.user.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(safeLimit);
}
