import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
import AccessLogView from './access-log-view';

interface AccessLogPageProps {
  params: Promise<{ projectId: string; secretId: string }>;
}

export default async function AccessLogPage({ params }: AccessLogPageProps) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId, secretId } = await params;

  const [projects, secretsRes, auditLogs] = await Promise.all([
    getProjects(),
    getSecrets(projectId, 'development'),
    getAuditLogs(100),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  // Find the secret
  const secret = secretsRes.find((s) => s.id === secretId);
  if (!secret) {
    redirect(`/dashboard/${projectId}/secrets`);
  }

  // Filter audit logs for this secret
  const secretLogs = auditLogs.filter(
    (log) => log.secretId === secretId || log.secretKeyName === secret.keyName
  );

  return <AccessLogView project={project} secret={secret} logs={secretLogs} />;
}