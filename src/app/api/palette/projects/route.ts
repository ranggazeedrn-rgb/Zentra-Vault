import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const projects = await getProjects();

  // Get secret counts for each project
  const projectsWithCounts = await Promise.all(
    projects.map(async (project) => {
      const secrets = await getSecrets(project.id, 'development');
      const stagingSecrets = await getSecrets(project.id, 'staging');
      const prodSecrets = await getSecrets(project.id, 'production');
      return {
        ...project,
        secretsCount: secrets.length + stagingSecrets.length + prodSecrets.length,
      };
    })
  );

  return NextResponse.json({ projects: projectsWithCounts });
}