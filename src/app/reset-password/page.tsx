'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight } from 'lucide-react';
import { resetPassword } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reset, setReset] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Token reset tidak ditemukan dalam URL.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({ token, password });
      if (res.error) {
        setError(res.error);
        return;
      }
      setReset(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengganti password.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (reset) {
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
              <Lock className="h-5 w-5 text-[#8CB5F8] mx-auto" aria-hidden />
              <h1 className="mt-4 text-2xl font-semibold tracking-tight">
                Password berhasil diubah
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Password Anda telah diperbarui. Silakan masuk dengan password baru.
              </p>
              <div className="mt-8 flex items-center justify-center">
                <Link
                  href="/login"
                  className="btn-primary btn-sheen w-auto"
                >
                  Masuk &nbsp;<ArrowRight className="ml-2 h-4 w-4" aria-hidden />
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
          <Link href="/login" className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-slate-300 transition hover:text-white">
            Kembali ke masuk
          </Link>
        </nav>
      </header>

      <main className="relative z-10 flex min-h-screen items-center justify-center px-5 pb-16 pt-28">
        <div className="panel relative w-full max-w-sm overflow-hidden">
          <div className="relative z-10 p-6 sm:p-8">
            <Lock className="h-5 w-5 text-[#8CB5F8]" aria-hidden />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">
              Buat password baru
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Masukkan password baru untuk akun Anda.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="password" className="label">
                  Password baru
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="label">
                  Konfirmasi password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  className="field"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Mengubah…' : 'Ubah password'}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-400">
              Belum menerima link?{' '}
              <Link
                href="/forgot-password"
                className="font-semibold text-[#8CB5F8] hover:underline"
              >
                Minta link reset
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
