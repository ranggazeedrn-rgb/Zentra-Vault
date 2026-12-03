import { redirect } from 'next/navigation';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
import { getServerSession } from '@/lib/session';
import { VaultWorkspace } from '@/components/vault-workspace';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const [projects, initialLogs] = await Promise.all([
    getProjects(),
    getAuditLogs(50),
  ]);
  const initialSecrets = projects[0]
    ? await getSecrets(projects[0].id, 'development')
    : [];

  return (
    <VaultWorkspace
      userEmail={session.user.email}
      initialTwoFactorEnabled={Boolean((session.user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled)}
      initialProjects={projects}
      initialSecrets={initialSecrets}
      initialLogs={initialLogs}
    />
  );
}
