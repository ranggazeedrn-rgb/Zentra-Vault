'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { verifyEmail } from '@/actions/auth';

export default function VerifyEmailPage() {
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

  if (status === 'loading') {
    return (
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
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">Memverifikasi email...</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Mohon tunggu sebentar.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (status === 'success') {
    return (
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
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-emerald-400" aria-hidden />
              </div>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">Email terverifikasi</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Email Anda telah berhasil diverifikasi. Silakan masuk ke akun Anda.
              </p>
              <div className="mt-8 flex items-center justify-center">
                <Link
                  href="/login"
                  className="btn-primary btn-sheen w-auto"
                >
                  Masuk &nbsp;
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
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
            <div className="mx-auto h-12 w-12 rounded-full bg-red-500/15 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-red-400" aria-hidden />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">Verifikasi gagal</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {error || 'Token verifikasi tidak valid atau sudah kedaluwarsa.'}
            </p>
            <div className="mt-8 flex flex-col items-center gap-3">
              <Link
                href="/forgot-password"
                className="btn-primary btn-sheen w-auto"
              >
                Minta link verifikasi baru
              </Link>
              <Link
                href="/login"
                className="text-sm text-slate-400 hover:text-white underline"
              >
                Kembali ke masuk
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}