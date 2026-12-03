'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AtSign,
  KeyRound,
  Monitor,
  LifeBuoy,
  Fingerprint,
  Bell,
  SlidersHorizontal,
  Trash2,
  ChevronRight,
  User,
  Mail,
  Lock,
  ShieldCheck,
  Users,
  Folder,
  Key,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function formatDate(date: Date | string): string {
  const d = new Date(date);
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
  return d.toLocaleDateString('id-ID', options);
}

interface UserData {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
}

interface StatsData {
  projectsCount: number;
  secretsCount: number;
  teamMembersCount: number;
}

interface SecurityData {
  twoFactorEnabled: boolean;
  passkeysCount: number;
  recoveryCodesLeft: number;
  activeSessionsCount: number;
}

interface AccountData {
  user: UserData;
  stats: StatsData;
  security: SecurityData;
}

interface AccountViewProps {
  data: AccountData;
}

export default function AccountView({ data }: AccountViewProps) {
  const { user, stats, security } = data;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [language, setLanguage] = useState('Bahasa Indonesia');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    // TODO: Implement update profile action
    await new Promise((r) => setTimeout(r, 500));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Your account</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Profile, sign-in security and connected devices.</p>
          </div>
          <Link href="/dashboard" className="btn-ghost self-start sm:self-auto">
            <ChevronRight className="h-4 w-4" aria-hidden />
            Back to dashboard
          </Link>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <section className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Profile</h2>
              </div>
              <div className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm font-semibold text-slate-200">
                    {getInitials(user.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-slate-200">{user.name}</span>
                      {user.emailVerified && (
                        <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">email verified</span>
                      )}
                    </span>
                    <span className="block truncate text-[11px] text-slate-400">{user.email}</span>
                  </span>
                </div>

                <form onSubmit={handleSaveProfile} className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="acc-name" className="label">Full name</label>
                    <input id="acc-name" type="text" className="field" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="acc-email" className="label">Email</label>
                    <input id="acc-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="acc-tz" className="label">Timezone</label>
                    <select id="acc-tz" className="field" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                      <option value="Asia/Jakarta">Asia/Jakarta (GMT+7)</option>
                      <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="acc-lang" className="label">Language</label>
                    <select id="acc-lang" className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
                      <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                      <option value="English">English</option>
                    </select>
                  </div>
                </form>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-slate-400">
                    Member since {formatDate(user.createdAt)}
                  </p>
                  <button type="button" className="btn-primary btn-sheen" disabled={saving}>
                    {saving ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Save changes'}
                  </button>
                </div>
              </div>
            </section>

            <section className="panel overflow-hidden mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Workspace</h2>
              </div>
              <dl className="divide-y divide-white/[0.06] text-sm">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="flex items-center gap-2 text-slate-400">
                    <Folder className="h-4 w-4" aria-hidden />
                    Role
                  </dt>
                  <dd className="text-slate-200">Owner</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="flex items-center gap-2 text-slate-400">
                    <Folder className="h-4 w-4" aria-hidden />
                    Projects
                  </dt>
                  <dd className="font-mono text-slate-200">{stats.projectsCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="flex items-center gap-2 text-slate-400">
                    <Key className="h-4 w-4" aria-hidden />
                    Secrets
                  </dt>
                  <dd className="font-mono text-slate-200">{stats.secretsCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <dt className="flex items-center gap-2 text-slate-400">
                    <Users className="h-4 w-4" aria-hidden />
                    Team members
                  </dt>
                  <dd className="font-mono text-slate-200">{stats.teamMembersCount}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div className="grid content-start gap-4">
            <section className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Security</h2>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                <li className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block text-sm text-slate-200">Two-factor auth</span>
                    <span className="block text-[11px] text-slate-400">Authenticator app</span>
                  </span>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    security.twoFactorEnabled
                      ? 'bg-emerald-400/10 text-emerald-200'
                      : 'bg-red-500/10 text-red-300'
                  }`}>
                    {security.twoFactorEnabled ? 'on' : 'off'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-slate-200">Passkeys</span>
                  <span className="font-mono text-xs text-slate-300">{security.passkeysCount}</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-slate-200">Recovery codes</span>
                  <span className="font-mono text-xs text-slate-300">{security.recoveryCodesLeft} left</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-slate-200">Active sessions</span>
                  <span className="font-mono text-xs text-slate-300">{security.activeSessionsCount}</span>
                </li>
              </ul>
            </section>

            <section className="panel overflow-hidden mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Manage</h2>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                <li>
                  <Link href="/change-email" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <AtSign className="h-4 w-4 text-slate-500" aria-hidden />
                      Change email
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/change-password" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-slate-500" aria-hidden />
                      Change password
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/sessions" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <Monitor className="h-4 w-4 text-slate-500" aria-hidden />
                      Devices & sessions
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/recovery-codes" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <LifeBuoy className="h-4 w-4 text-slate-500" aria-hidden />
                      Recovery codes
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/login-history" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-slate-500" aria-hidden />
                      Login history
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/passkeys" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <Fingerprint className="h-4 w-4 text-slate-500" aria-hidden />
                      Passkeys
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/security-alerts" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-slate-500" aria-hidden />
                      Security alerts
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/notification-preferences" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
                    <span className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4 text-slate-500" aria-hidden />
                      Notification preferences
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden />
                  </Link>
                </li>
                <li>
                  <Link href="/delete-account" className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-rose-200 transition hover:bg-rose-400/10">
                    <span className="flex items-center gap-2">
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Delete account
                    </span>
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}