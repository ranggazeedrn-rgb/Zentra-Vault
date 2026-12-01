'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { authClient, signIn, signUp } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'totp'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await signUp.email({
          name: name.trim() || email.split('@')[0],
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || 'Registrasi gagal.');
          return;
        }
        router.push('/dashboard');
        return;
      }

      const res = await signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setError(res.error.message || 'Email atau password salah.');
        return;
      }

      if ((res.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
        setMode('totp');
        return;
      }

      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTotpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({
        code: totpCode.trim(),
      });
      if (res.error) {
        setError(res.error.message || 'Kode 2FA tidak valid.');
        return;
      }
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifikasi 2FA gagal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12 bg-[radial-gradient(95%_58%_at_50%_0%,#1B459C_0%,#091229_45%,#05070B_100%)]">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0D1017]/95 p-7 shadow-2xl backdrop-blur">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logo/symbol.svg"
            alt="Zentra Vault"
            width="48"
            height="48"
            className="mb-3 flex-shrink-0"
          />
          <h1 className="text-xl font-bold tracking-tight">
            {mode === 'totp'
              ? 'Verifikasi 2FA'
              : mode === 'register'
                ? 'Buat Akun Zentra'
                : 'Masuk ke Zentra Secrets'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {mode === 'totp'
              ? 'Masukkan 6 digit kode dari aplikasi authenticator Anda'
              : 'Brankas API Key & Secrets terenkripsi AES-256-GCM'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {mode === 'totp' ? (
          <form onSubmit={handleTotpSubmit} className="space-y-4">
            <Input
              type="text"
              inputMode="numeric"
              placeholder="000000"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              maxLength={6}
              required
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {mode === 'register' && (
              <Input
                type="text"
                placeholder="Nama lengkap"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              type="password"
              placeholder="Password (min. 8 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? 'Memproses...'
                : mode === 'register'
                  ? 'Daftar Sekarang'
                  : 'Masuk'}
            </Button>
          </form>
        )}

        {mode !== 'totp' && (
          <p className="mt-5 text-center text-xs text-slate-400">
            {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
            <button
              type="button"
              className="font-semibold text-[#8CB5F8] hover:underline cursor-pointer"
              onClick={() => {
                setError(null);
                setMode(mode === 'login' ? 'register' : 'login');
              }}
            >
              {mode === 'login' ? 'Daftar' : 'Masuk'}
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
