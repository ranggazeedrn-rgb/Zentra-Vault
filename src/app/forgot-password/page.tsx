'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { requestPasswordReset } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Suspense } from 'react';

function ForgotPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('callbackUrl') || '/login';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await requestPasswordReset({ email });
      if (res.error) {
        setError(res.error);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat meminta reset password.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070B]" />}>
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <nav className="nav-pill flex h-12 w-full max-w-xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
            <Link href={redirectTo} className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-slate-300 transition hover:text-white">
              Kembali ke masuk
            </Link>
          </nav>
        </header>

        <main className="relative z-10 flex min-h-screen items-center justify-center px-5 pb-16 pt-28">
          {!sent ? (
            <div className="panel relative w-full max-w-sm overflow-hidden">
              <div className="relative z-10 p-6 sm:p-8">
                <Mail className="h-5 w-5 text-[#8CB5F8]" aria-hidden />
                <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                  Lupa password?
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Masukkan email terkait akun Anda. Kami akan kirimkan link untuk
                  membuat password baru.
                </p>

                {error && (
                  <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="email" className="label">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Mengirim…' : 'Kirim link reset'}
                  </Button>
                </form>

                <p className="mt-6 text-center text-xs text-slate-400">
                  Sudah ingat password?{' '}
                  <Link
                    href={redirectTo}
                    className="font-semibold text-[#8CB5F8] hover:underline"
                  >
                    Masuk di sini
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            <div className="panel relative w-full max-w-sm overflow-hidden">
              <div className="relative z-10 p-6 sm:p-8 text-center">
                <Lock className="h-5 w-5 text-[#8CB5F8] mx-auto" aria-hidden />
                <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                  Periksa email Anda
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Kami telah mengirimkan link reset password ke {email}. Link ini
                  berlaku selama 60 menit.
                </p>

                <div className="mt-8 flex flex-col items-center gap-3">
                  <Link
                    href={redirectTo}
                    className="btn-primary btn-sheen w-auto"
                  >
                    Kembali ke halaman masuk
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </Suspense>
  );
}
export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading...</div>}>
      <ForgotPasswordPageContent />
    </Suspense>
  );
}
