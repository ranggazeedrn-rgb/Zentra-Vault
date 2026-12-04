'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { verifyEmail } from '@/actions/auth';
import { Suspense } from 'react';

function VerifyEmailPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function verify() {
      if (!token) {
        setStatus('error');
        setError('Token verifikasi tidak ditemukan dalam URL.');
        return;
      }

      try {
        const res = await verifyEmail({ token });
        if (res.error) {
          setStatus('error');
          setError(res.error);
        } else {
          setStatus('success');
        }
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat verifikasi.');
      }
    }
    verify();
  }, [token]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070B]" />}>
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <nav className="nav-pill flex h-12 w-full max-w-xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
          </nav>
        </header>

        <main className="relative z-10 flex min-h-screen items-center justify-center px-5 pb-16 pt-28">
          <div className="panel relative w-full max-w-sm overflow-hidden">
            <div className="relative z-10 p-6 sm:p-8 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-[#8CB5F8]/15 flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-[#8CB5F8] animate-spin" aria-hidden />
              </div>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                Memverifikasi email...
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Mohon tunggu sebentar.
              </p>
            </div>
          </div>
        </main>
      </div>
    </Suspense>
  );
}
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading...</div>}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
