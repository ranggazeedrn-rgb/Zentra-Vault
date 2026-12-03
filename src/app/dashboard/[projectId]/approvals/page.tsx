import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getApprovals } from '@/actions/approvals';
import { getAuditLogs } from '@/actions/audit';
import ApprovalsView from './approvals-view';

export default async function ApprovalsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId } = await params;

  const [projects, approvalsRes, auditLogs] = await Promise.all([
    getProjects(),
    getApprovals(projectId, 'all'),
    getAuditLogs(50),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  return <ApprovalsView project={project} approvals={approvalsRes.data || []} initialLogs={auditLogs} />;
}