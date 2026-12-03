import { getLoginHistory } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import LoginHistoryView from './login-history-view';

export default async function LoginHistoryPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getLoginHistory();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat riwayat login</div>;
  }

  return <LoginHistoryView logs={result.data} />;
}