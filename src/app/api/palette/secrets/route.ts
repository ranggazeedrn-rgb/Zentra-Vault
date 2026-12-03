import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import { NextResponse } from 'next/server';
import type { SecretListItem } from '@/actions/secrets';
import type { Environment } from '@/db/schema';

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const projects = await getProjects();

  const allSecrets: (SecretListItem & { projectId: string; environment: Environment })[] = [];

  for (const project of projects) {
    const [devSecrets, stagingSecrets, prodSecrets] = await Promise.all([
      getSecrets(project.id, 'development'),
      getSecrets(project.id, 'staging'),
      getSecrets(project.id, 'production'),
    ]);

    allSecrets.push(
      ...devSecrets.map((s) => ({ ...s, projectId: project.id, environment: 'development' as const })),
      ...stagingSecrets.map((s) => ({ ...s, projectId: project.id, environment: 'staging' as const })),
      ...prodSecrets.map((s) => ({ ...s, projectId: project.id, environment: 'production' as const })),
    );
  }

  return NextResponse.json({ secrets: allSecrets });
}