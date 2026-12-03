import { getNotificationPreferences, updateNotificationPreference } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import NotificationPreferencesView from './notification-preferences-view';

export default async function NotificationPreferencesPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getNotificationPreferences();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat preferensi notifikasi</div>;
  }

  return <NotificationPreferencesView initialNotifications={result.data.notifications} onUpdate={updateNotificationPreference} />;
}