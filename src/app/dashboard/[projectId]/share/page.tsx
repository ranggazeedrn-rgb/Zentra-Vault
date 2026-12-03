import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import { getShareLinks } from '@/actions/share';
import { getAuditLogs } from '@/actions/audit';
import ShareView from './share-view';

export default async function SharePage({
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

  // Load secrets for all environments for the secret selector
  const [devSecrets, stagingSecrets, prodSecrets] = await Promise.all([
    getSecrets(projectId, 'development'),
    getSecrets(projectId, 'staging'),
    getSecrets(projectId, 'production'),
  ]);

  const shareLinksRes = await getShareLinks(projectId);

  return (
    <ShareView
      project={project}
      secrets={[
        ...devSecrets.map((s) => ({ ...s, environment: 'development' as const })),
        ...stagingSecrets.map((s) => ({ ...s, environment: 'staging' as const })),
        ...prodSecrets.map((s) => ({ ...s, environment: 'production' as const })),
      ]}
      shareLinks={shareLinksRes.data || []}
      initialLogs={auditLogs}
    />
  );
}