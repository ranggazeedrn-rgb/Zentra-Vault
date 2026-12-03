import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import ReferencesView from './references-view';

interface ReferencesPageProps {
  params: Promise<{ projectId: string; secretId: string }>;
}

export default async function ReferencesPage({ params }: ReferencesPageProps) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId, secretId } = await params;

  const [projects, secretsRes] = await Promise.all([
    getProjects(),
    getSecrets(projectId, 'production'),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  const secret = secretsRes.find((s) => s.id === secretId);
  if (!secret) {
    redirect(`/dashboard/${projectId}/secrets`);
  }

  // Get all production secrets for reference resolution
  const allSecrets = await getSecrets(projectId, 'production');

  return <ReferencesView project={project} secret={secret} allSecrets={allSecrets} />;
}