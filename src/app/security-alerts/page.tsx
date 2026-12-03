import { getSecurityNotifications, updateSecurityNotification, updateInAppNotifications } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import SecurityAlertsView from './security-alerts-view';

export default async function SecurityAlertsPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getSecurityNotifications();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat preferensi notifikasi</div>;
  }

  return <SecurityAlertsView initialData={result.data} onUpdateAlert={updateSecurityNotification} onUpdateInApp={updateInAppNotifications} />;
}