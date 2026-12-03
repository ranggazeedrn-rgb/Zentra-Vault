'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Fingerprint, Lock } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register' | 'totp'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title =
    mode === 'totp'
      ? 'Two-factor check'
      : mode === 'register'
        ? 'Create your vault'
        : 'Sign in to your vault';

  const subtitle =
    mode === 'totp'
      ? 'Enter the 6-digit code from your authenticator app.'
      : mode === 'register'
        ? 'One encrypted home for every project key.'
        : 'Use the email and password tied to your workspace.';

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await authClient.signUp.email({
          name: name.trim() || email.split('@')[0],
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || 'Registration failed.');
          return;
        }
        router.push('/dashboard');
        return;
      }

      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setError(res.error.message || 'Email or password is incorrect.');
        return;
      }

      if ((res.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
        setMode('totp');
        return;
      }

      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTotpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await (authClient as any).twoFactor.verifyTotp({
        code: totpCode.trim(),
      });
      if (res.error) {
        setError(res.error.message || 'That code is not valid.');
        return;
      }
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Two-factor verification failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav className="nav-pill flex h-12 w-full max-w-xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo/symbol.svg"
              alt=""
              width="24"
              height="24"
              className="flex-shrink-0"
            />
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to home
          </Link>
        </nav>
      </header>

      <main className="relative z-10 flex min-h-screen items-center justify-center px-5 pb-16 pt-28">
        <div className="panel relative w-full max-w-sm overflow-hidden">
          <div className="relative z-10 p-6 sm:p-8">
            <Lock className="h-5 w-5 text-[#8CB5F8]" aria-hidden />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{subtitle}</p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            {mode === 'totp' ? (
              <form onSubmit={handleTotpSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="totp" className="label">
                    Authentication code
                  </label>
                  <input
                    id="totp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    maxLength={6}
                    className="field font-mono tracking-[0.3em]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary btn-sheen w-full"
                  disabled={loading}
                >
                  {loading ? 'Verifying…' : 'Verify & continue'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="name" className="label">
                      Full name
                    </label>
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="field"
                      required
                    />
                  </div>
                )}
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
                <div>
                  <label htmlFor="password" className="label">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    className="field"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary btn-sheen w-full"
                  disabled={loading}
                >
                  {loading
                    ? 'Working…'
                    : mode === 'register'
                      ? 'Create account'
                      : 'Sign in'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </form>
            )}

            {mode !== 'totp' && (
              <>
                <div className="mt-6 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-400">
                  <span className="h-px flex-1 bg-white/10" />
                  or
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                <button
                  type="button"
                  className="btn-ghost mt-4 w-full"
                  onClick={() => {
                    setError(null);
                    setMode(mode === 'login' ? 'register' : 'login');
                  }}
                >
                  {mode === 'login' ? 'Create an account' : 'Sign in instead'}
                </button>
              </>
            )}

            <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
              <Fingerprint
                className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[#8CB5F8]"
                aria-hidden
              />
              TOTP two-factor is requested right after sign-in.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
