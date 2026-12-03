import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getProjectMembers } from '@/actions/settings';
import { getAuditLogs } from '@/actions/audit';
import SettingsView from './settings-view';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId } = await params;

  const [projects, members, auditLogs] = await Promise.all([
    getProjects(),
    getProjectMembers(projectId),
    getAuditLogs(100),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  return <SettingsView project={project} members={members} initialLogs={auditLogs} />;
}