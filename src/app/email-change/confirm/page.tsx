import { redirect } from 'next/navigation';
import { confirmEmailChange } from '@/actions/email-change';
import EmailChangeConfirmView from './confirm-view';

interface EmailChangeConfirmPageProps {
  searchParams: Promise<{ token: string; type: 'old' | 'new' }>;
}

export default async function EmailChangeConfirmPage({ searchParams }: EmailChangeConfirmPageProps) {
  const { token, type } = await searchParams;

  if (!token || !type) {
    return <EmailChangeConfirmView error="Link tidak valid." />;
  }

  const result = await confirmEmailChange({ token });

  if (!result.success) {
    return <EmailChangeConfirmView error={result.error} />;
  }

  return <EmailChangeConfirmView data={result.data!} />;
}