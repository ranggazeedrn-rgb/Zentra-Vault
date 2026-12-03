import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getProjects } from '@/actions/projects';
import { getWebhooks } from '@/actions/webhooks';
import WebhooksView from './webhooks-view';

interface WebhooksPageProps {
  params: Promise<{ projectId: string }>;
}

export default async function WebhooksPage({ params }: WebhooksPageProps) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { projectId } = await params;

  const [projects, webhooksRes] = await Promise.all([
    getProjects(),
    getWebhooks(projectId),
  ]);

  const project = projects.find((p) => p.id === projectId);
  if (!project) {
    redirect('/dashboard');
  }

  return <WebhooksView project={project} webhooks={webhooksRes.data || []} />;
}