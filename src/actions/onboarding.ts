'use server';

import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { projects, secrets, apiTokens } from '@/db/schema';
import { requireSession } from '@/lib/session';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  href?: string;
  actionLabel?: string;
}

export async function getOnboardingProgress(): Promise<{
  success: boolean;
  error?: string;
  data?: OnboardingStep[];
}> {
  const session = await requireSession();

  // Check completion status for each step
  const [projectRes] = await db
    .select({ count: sql`count(*)` })
    .from(projects)
    .where(eq(projects.userId, session.user.id))
    .limit(1);

  const [secretRes] = await db
    .select({ count: sql`count(*)` })
    .from(secrets)
    .innerJoin(projects, eq(secrets.projectId, projects.id))
    .where(eq(projects.userId, session.user.id))
    .limit(1);

  const [tokenRes] = await db
    .select({ count: sql`count(*)` })
    .from(apiTokens)
    .where(eq(apiTokens.userId, session.user.id))
    .limit(1);

  const hasProject = Number(projectRes?.count ?? 0) > 0;
  const hasSecret = Number(secretRes?.count ?? 0) > 0;
  const hasToken = Number(tokenRes?.count ?? 0) > 0;

  const steps: OnboardingStep[] = [
    {
      id: 'project',
      title: 'Create a project',
      description: hasProject ? 'vault-web is ready.' : 'Create your first project to organize secrets.',
      completed: hasProject,
      href: '/dashboard',
      actionLabel: hasProject ? undefined : 'Create project',
    },
    {
      id: 'secret',
      title: 'Add your first secret',
      description: hasSecret
        ? `${secretRes?.count ?? 0} secrets across environments.`
        : 'Add API keys, database URLs, or any sensitive values.',
      completed: hasSecret,
      href: hasProject ? '/dashboard' : undefined,
      actionLabel: hasSecret ? undefined : 'Add secret',
    },
    {
      id: 'cli',
      title: 'Install the CLI',
      description: 'npm i -g @zentra/cli',
      completed: false, // Can't detect CLI install server-side
      href: '/tokens',
      actionLabel: 'Open CLI',
    },
    {
      id: 'token',
      title: 'Create a service token',
      description: hasToken ? 'Service tokens ready for CI/CD.' : 'Scoped to production, read-only.',
      completed: hasToken,
      href: '/tokens',
      actionLabel: hasToken ? undefined : 'Create token',
    },
  ];

  return { success: true, data: steps };
}