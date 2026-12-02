import Link from 'next/link';
import { getServerSession } from '@/lib/session';

export default async function HomePage() {
  const session = await getServerSession();
  return <LandingPage isLoggedIn={Boolean(session?.user)} />;
}

function LandingPage({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <main className="min-h-screen flex flex-col bg-[#05070B] text-white">
      <header className="border-b border-white/10 bg-[#05070B]/80 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/logo/symbol.svg"
              alt="Zentra Vault"
              width="32"
              height="32"
              className="flex-shrink-0"
            />
            <span className="font-semibold tracking-tight">Zentra Vault</span>
          </div>
          <div className="flex gap-2">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#1B56F0] via-[#4C87FF] to-[#7EB2FF] text-xs text-white shadow shadow-blue-500/20 transition hover:opacity-95"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-1.5 rounded-xl border border-white/15 text-xs text-slate-300 hover:bg-white/5 transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/login"
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#1B56F0] via-[#4C87FF] to-[#7EB2FF] text-xs text-white shadow shadow-blue-500/20 transition hover:opacity-95"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <img
          src="/logo/symbol.svg"
          alt="Zentra Vault"
          width="64"
          height="64"
          className="mx-auto mb-6"
        />
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
          Zentra Vault
        </h1>
        <p className="text-lg text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
          Brankas API Key &amp; Secrets untuk tim Anda. Envelope Encryption
          AES-256-GCM, 2FA TOTP, dan audit log setiap akses sensitif.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="flex-1 sm:flex-none w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#1B56F0] via-[#4C87FF] to-[#7EB2FF] text-sm font-semibold text-white shadow-[0_6px_20px_rgba(46,101,216,0.35)] hover:opacity-95 transition"
            >
              Buka Dashboard Vault
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="flex-1 sm:flex-none w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#1B56F0] via-[#4C87FF] to-[#7EB2FF] text-sm font-semibold text-white shadow-[0_6px_20px_rgba(46,101,216,0.35)] hover:opacity-95 transition"
              >
                Masuk ke Vault
              </Link>
              <Link
                href="/login"
                className="flex-1 sm:flex-none w-full sm:w-auto px-6 py-3 rounded-2xl border border-white/15 bg-[#0D1017]/80 text-sm font-semibold text-slate-200 hover:bg-white/5 transition"
              >
                Daftar Akun Baru
              </Link>
            </>
          )}
        </div>
        {!isLoggedIn && (
          <p className="mt-6 text-xs text-slate-500">
            Sudah punya akun?{' '}
            <Link href="/login" className="text-[#8CB5F8] hover:underline">
              Masuk di sini
            </Link>
            .
          </p>
        )}
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 border-t border-white/6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-8">
          Keamanan bawaan
        </h2>
        <ul className="grid md:grid-cols-3 gap-6">
          <li className="rounded-2xl border border-white/6 bg-[#0D1017] p-6">
            <h3 className="text-sm font-bold mb-2">Envelope AES-256-GCM</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Setiap secret dengan kunci data sendiri yang di-wrap oleh master
              key. Nilai asli tidak pernah sampai ke klien.
            </p>
          </li>
          <li className="rounded-2xl border border-white/6 bg-[#0D1017] p-6">
            <h3 className="text-sm font-bold mb-2">2FA TOTP</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verifikasi dua tahap dengan aplikasi authenticator untuk mengamankan
              akses akun Anda.
            </p>
          </li>
          <li className="rounded-2xl border border-white/6 bg-[#0D1017] p-6">
            <h3 className="text-sm font-bold mb-2">Audit Trail</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Setiap aksi sensitif — buat, reveal, ubah, hapus, export — dicatat
              dengan siapa, kapan, dan apa yang dilakukan.
            </p>
          </li>
        </ul>
      </section>
    </main>
  );
}
