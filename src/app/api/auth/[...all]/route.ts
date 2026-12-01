import { NextResponse, type NextRequest } from 'next/server';
import { toNextJsHandler } from 'better-auth/next-js';
import { ZodError } from 'zod';
import { auth } from '@/lib/auth';

const handler = toNextJsHandler(auth);

function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const message =
      err.issues.map((issue) => issue.message).filter(Boolean).join(', ') ||
      'Data yang dikirim tidak valid.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const message =
    err instanceof Error && err.message
      ? err.message
      : 'Terjadi kesalahan pada server.';
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(req: NextRequest) {
  try {
    return await handler.GET(req);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    return await handler.POST(req);
  } catch (err) {
    return handleApiError(err);
  }
}
