import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getAccountData } from '@/actions/auth';
import ChangeEmailView from './change-email-view';

export default async function ChangeEmailPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getAccountData();

  if (!result.success || !result.data) {
    redirect('/account');
  }

  return <ChangeEmailView currentEmail={result.data.user.email} />;
}