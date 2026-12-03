import { getRecoveryCodes, regenerateRecoveryCodes } from '@/actions/auth';
import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import RecoveryCodesView from './recovery-codes-view';

export default async function RecoveryCodesPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getRecoveryCodes();

  if (!result.success || !result.data) {
    return <div className="min-h-screen flex items-center justify-center text-red-400">Gagal memuat recovery codes</div>;
  }

  return (
    <RecoveryCodesView
      initialCodes={result.data.codes}
      usedCount={result.data.usedCount}
      totalCount={result.data.totalCount}
      onRegenerate={regenerateRecoveryCodes}
    />
  );
}