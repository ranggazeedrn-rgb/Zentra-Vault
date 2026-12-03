import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import TwoFactorResetView from './two-factor-reset-view';

export default async function TwoFactorResetPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  return <TwoFactorResetView />;
}