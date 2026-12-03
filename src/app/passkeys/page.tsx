import { getPasskeys } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import PasskeysView from './passkeys-view';

export default async function PasskeysPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getPasskeys();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat passkeys</div>;
  }

  return <PasskeysView initialPasskeys={result.data} />;
}