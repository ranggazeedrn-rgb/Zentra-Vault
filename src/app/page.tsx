import Link from 'next/link';
import {
  ArrowRight,
  Copy,
  Eye,
  Fingerprint,
  Lock,
  ScrollText,
  ShieldCheck,
  Shield,
  KeyRound,
  Terminal,
  GitBranch,
  Zap,
} from 'lucide-react';
import { getServerSession } from '@/lib/session';

export const dynamic = 'force-dynamic';

const previewRows = [
  { key: 'OPENAI_API_KEY', hint: 'sk-••••••••••••••••' },
  { key: 'DATABASE_URL', hint: 'postgres://••••••••' },
  { key: 'STRIPE_SECRET', hint: 'sk_live_••••••••' },
];

const features = [
  {
    icon: Shield,
    title: 'Envelope Encryption',
    desc: 'AES-256-GCM per-secret data keys, wrapped by a master key. Rotate without re-encrypting values.',
  },
  {
    icon: KeyRound,
    title: 'TOTP 2FA & Passkeys',
    desc: 'Built-in authenticator app support and WebAuthn passkeys. No third-party auth required.',
  },
  {
    icon: ScrollText,
    title: 'Full Audit Trail',
    desc: 'Every reveal, edit, and export is logged with user, timestamp, and context. Export anytime.',
  },
  {
    icon: Terminal,
    title: 'CLI & API Tokens',
    desc: 'Scoped service tokens for CI/CD. Pull secrets at runtime — no .env files in your repo.',
  },
  {
    icon: GitBranch,
    title: 'Environment Workflows',
    desc: 'Development, staging, production. Clone, compare, and promote with one click.',
  },
  {
    icon: Zap,
    title: 'Instant Sharing',
    desc: 'Create expiring, view-limited links for teammates. Revocable anytime, always audited.',
  },
];

export default async function HomePage() {
  const session = await getServerSession();
  return <LandingPage isLoggedIn={Boolean(session?.user)} />;
}

function LandingPage({ isLoggedIn }: { isLoggedIn: boolean }) {
  const primaryHref = isLoggedIn ? '/dashboard' : '/login';
  const primaryLabel = isLoggedIn ? 'Open dashboard' : 'Create your vault';

  return (
    <div className="min-h-screen bg-[#05070B] text-white antialiased">
      {/* Background layers */}
      <div aria-hidden="true" className="bg-layers fixed inset-0 -z-10">
        <div className="bg-ring-move">
          <div className="bg-dial" />
          <div className="bg-ring" />
        </div>
        <div className="bg-aurora" />
        <div className="bg-aurora-2" />
        <div className="bg-aurora-3" />
        <div className="bg-radar" />
        <canvas className="bg-dust" id="dust" />
        <div className="bg-vignette" />
        <div className="bg-noise" />
      </div>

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

          <div className="flex items-center gap-1">
            {!isLoggedIn && (
              <Link
                href="/login"
                className="hidden px-3 text-[13px] text-slate-300 transition hover:text-white sm:inline"
              >
                Sign in
              </Link>
            )}
            <Link href={primaryHref} className="btn-primary btn-sheen">
              {primaryLabel}
            </Link>
          </div>
        </nav>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="hero-rise mx-auto max-w-3xl px-5 pb-12 pt-36 text-center sm:px-6 sm:pt-44">
            <div className="scan-wrap">
              <h1 className="scan-text text-4xl font-semibold leading-[1.03] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                Every key in one quiet vault.
              </h1>
              <span aria-hidden="true" className="scan-line" />
            </div>
            <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-slate-400">
              Every key, encrypted and in one place. Nothing to install, nothing
              to configure.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href={primaryHref} className="btn-primary btn-sheen">
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              {!isLoggedIn && (
                <Link
                  href="/login"
                  className="rounded-full px-3 py-2.5 text-sm text-slate-300 underline-offset-4 transition hover:text-white hover:underline"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Product panel */}
        <section className="relative mx-auto max-w-3xl px-5 pb-10 sm:px-6">
          <div className="panel relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-[#8CB5F8]" aria-hidden />
                <span className="text-sm font-medium">vault-web</span>
                <span className="text-xs text-slate-400">/ production</span>
              </div>
              <span className="text-xs text-slate-400">3 keys</span>
            </div>

            <ul className="relative z-10 divide-y divide-white/[0.06]">
              {previewRows.map((row) => (
                <li
                  key={row.key}
                  className="panel-row flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-slate-300">
                      {row.key}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-400">
                      {row.hint}
                      <span className="caret" />
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-3 text-slate-500">
                    <Eye className="h-4 w-4" aria-hidden />
                    <Copy className="h-4 w-4" aria-hidden />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features grid */}
        <section className="relative mx-auto max-w-5xl px-5 py-10 sm:px-6 lg:py-16">
          <div className="text-center mb-12">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Why Zentra Vault</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Built for how teams actually work with secrets.
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <article
                key={feature.title}
                className="panel group relative overflow-hidden animate-slide-up"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-[#8CB5F8] group-hover:bg-white/10 transition-colors">
                    <feature.icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Security labels */}
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 pb-24 text-xs text-slate-400 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#8CB5F8]" aria-hidden />
            AES-256-GCM
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Fingerprint className="h-3.5 w-3.5 text-[#8CB5F8]" aria-hidden />
            TOTP 2FA
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ScrollText className="h-3.5 w-3.5 text-[#8CB5F8]" aria-hidden />
            Audit trail
          </span>
          <span className="inline-flex items-center gap-1.5">
            <KeyRound className="h-3.5 w-3.5 text-[#8CB5F8]" aria-hidden />
            Passkeys ready
          </span>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <img
              src="/logo/symbol.svg"
              alt=""
              width="18"
              height="18"
              className="flex-shrink-0"
            />
            <span>© 2026 Zentra Vault</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href={primaryHref} className="transition hover:text-white">
              {isLoggedIn ? 'Dashboard' : 'Sign in'}
            </Link>
            <span>Secrets manager</span>
          </div>
        </div>
      </footer>

      {/* Dust canvas initialization */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              const canvas = document.getElementById('dust');
              if (!canvas) return;
              const ctx = canvas.getContext('2d');
              let w = 0, h = 0, particles = [], raf = 0;
              function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
              function init() {
                particles = Array.from({length: Math.min(120, Math.floor(w * h / 15000))}, () => ({
                  x: Math.random() * w, y: Math.random() * h,
                  vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
                  r: Math.random() * 1.2 + 0.3, o: Math.random() * 0.3 + 0.1
                }));
              }
              function step() {
                ctx.clearRect(0, 0, w, h);
                for (const p of particles) {
                  p.x += p.vx; p.y += p.vy;
                  if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
                  if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
                  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                  ctx.fillStyle = 'rgba(140, 181, 248, ' + p.o + ')'; ctx.fill();
                }
                raf = requestAnimationFrame(step);
              }
              function handleResize() { resize(); init(); }
              window.addEventListener('resize', handleResize, {passive: true});
              resize(); init(); step();
              // Cleanup on navigation
              document.addEventListener('astro:after-swap', () => { cancelAnimationFrame(raf); window.removeEventListener('resize', handleResize); }, {once: true});
            })();
          `,
        }}
      />
    </div>
  );
}
