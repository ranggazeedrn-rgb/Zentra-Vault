import { getServerSession } from '@/lib/session';
import { redirect } from 'next/navigation';
import { getOnboardingProgress } from '@/actions/onboarding';
import OnboardingView from './onboarding-view';

export default async function OnboardingPage() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect('/login');
  }

  const result = await getOnboardingProgress();

  return <OnboardingView steps={result.data || []} />;
}