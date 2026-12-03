import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getTokens, type APIToken } from '@/actions/tokens';
import { getAuditLogs } from '@/actions/audit';
import TokensView from './tokens-view';

export default async function TokensPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId } = await params;

  const [projects, tokens, auditLogs] = await Promise.all([
    getProjects(),
    getTokens(projectId),
    getAuditLogs(50),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  return <TokensView project={project} tokens={tokens.data || []} initialLogs={auditLogs} />;
}