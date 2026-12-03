import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import DeleteAccountView from './delete-account-view';

export default async function DeleteAccountPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  return <DeleteAccountView />;
}