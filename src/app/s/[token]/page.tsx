import { notFound } from 'next/navigation';
import { getShareLinkByToken } from '@/actions/share';
import ShareAccessView from './share-access-view';

interface SharePageProps {
  params: Promise<{ token: string }>;
}

export default async function SharePage({ params }: SharePageProps) {
  const { token } = await params;
  const result = await getShareLinkByToken(token);

  if (!result.valid || !result.data) {
    return <ShareAccessView error={result.error} />;
  }

  return <ShareAccessView data={result.data} />;
}