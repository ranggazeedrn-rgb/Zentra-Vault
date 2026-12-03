import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecret, revealSecret, deleteSecret, type SecretDetail } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
import SecretDetailView from './secret-detail-view';

export default async function SecretDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; secretId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId, secretId } = await params;

  const [projects, secret, auditLogs] = await Promise.all([
    getProjects(),
    getSecret(secretId),
    getAuditLogs(50),
  ]);

  if (!projects.some((p) => p.id === projectId)) {
    redirect('/dashboard');
  }

  if (!secret || secret.projectId !== projectId) {
    redirect('/dashboard');
  }

  return <SecretDetailView projectId={projectId} secret={secret} initialLogs={auditLogs} />;
}