import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { getNotifications } from '@/actions/notifications';
import NotificationsView from './notifications-view';

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const { filter } = await searchParams;
  const kind = filter as 'security' | 'rotation' | 'approval' | 'system' | undefined;

  const result = await getNotifications(kind, 50);

  return <NotificationsView notifications={result.data || []} activeFilter={kind || 'all'} />;
}