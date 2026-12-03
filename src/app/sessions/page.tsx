import { getSessions, revokeSession } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import SessionsView from './sessions-view';

export default async function SessionsPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getSessions();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat session</div>;
  }

  return <SessionsView sessions={result.data} />;
}