import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getAuditLogs } from '@/actions/audit';
import BackupView from './backup-view';

export default async function BackupPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId } = await params;

  const [projects, auditLogs] = await Promise.all([
    getProjects(),
    getAuditLogs(50),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  return <BackupView project={project} initialLogs={auditLogs} />;
}