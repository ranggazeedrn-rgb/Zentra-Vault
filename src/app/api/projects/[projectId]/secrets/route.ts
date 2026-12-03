import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { getSecrets } from '@/actions/secrets';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await getServerSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId } = await params;
  const { searchParams } = new URL(request.url);
  const environment = searchParams.get('environment') as 'development' | 'staging' | 'production' || 'development';

  try {
    const secrets = await getSecrets(projectId, environment);
    return NextResponse.json({ secrets });
  } catch (err) {
    console.error('Failed to fetch secrets:', err);
    return NextResponse.json({ error: 'Failed to fetch secrets' }, { status: 500 });
  }
}