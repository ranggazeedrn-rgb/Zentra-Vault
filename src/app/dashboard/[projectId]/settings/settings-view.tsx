'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  X,
  UserPlus,
  Mail,
  Shield,
  Trash2,
  Send,
  AlertTriangle,
  Loader2,
  GitCompare,
  KeyRound,
  RotateCw,
  Download,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { inviteMember, updateMember, removeMember, resendInvitation, type ProjectMember } from '@/actions/settings';
import { getAuditLogs } from '@/actions/audit';
import type { Environment } from '@/db/schema';

const ENV_LABELS: Record<Environment, string> = {
  development: 'Development',
  staging: 'Staging',
  production: 'Production',
};

const ENV_PILL: Record<Environment, string> = {
  development: 'bg-white/5 text-slate-400',
  staging: 'bg-white/5 text-slate-300',
  production: 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
};

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  developer: 'Developer',
  viewer: 'Viewer',
};

const ROLE_PILL: Record<string, string> = {
  owner: 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
  admin: 'bg-amber-400/10 text-amber-200',
  developer: 'bg-emerald-400/10 text-emerald-200',
  viewer: 'bg-white/5 text-slate-300',
};

interface SettingsViewProps {
  project: { id: string; name: string; slug: string };
  members: ProjectMember[];
  initialLogs: Array<{
    id: string;
    action: string;
    secretKeyName: string | null;
    environment: Environment | null;
    metadata: string | null;
    createdAt: Date;
    projectName: string | null;
  }>;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function formatTimeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function SettingsView({ project, members: initialMembers, initialLogs }: SettingsViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'members' | 'encryption' | 'audit'>('members');
  const [members, setMembers] = useState<ProjectMember[]>(initialMembers);
  const [logs, setLogs] = useState(initialLogs);
  const [visible, setVisible] = useState(false);

  // Members tab state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'developer' | 'viewer'>('developer');
  const [inviteProdAccess, setInviteProdAccess] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Encryption tab state
  const [rotating, setRotating] = useState(false);
  const [rotationProgress, setRotationProgress] = useState<{ current: number; total: number } | null>(null);
  const [keyHistory, setKeyHistory] = useState<Array<{ keyId: string; status: 'active' | 'retired'; wrappedCount: number; rotatedAt: Date; completedAt: Date | null }>>([]);

  // Audit tab state
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [envFilter, setEnvFilter] = useState('all');
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setMembers(initialMembers);
  }, [initialMembers]);

  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  // Mock key history data
  useEffect(() => {
    setKeyHistory([
      { keyId: 'mk_2026_04', status: 'active', wrappedCount: 1284, rotatedAt: new Date('2026-04-04'), completedAt: new Date('2026-04-04') },
      { keyId: 'mk_2025_10', status: 'retired', wrappedCount: 1284, rotatedAt: new Date('2025-10-15'), completedAt: new Date('2025-10-16') },
      { keyId: 'mk_2025_03', status: 'retired', wrappedCount: 940, rotatedAt: new Date('2025-03-22'), completedAt: new Date('2025-03-23') },
    ]);
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviting(true);
    setInviteError(null);

    try {
      const res = await inviteMember({
        projectId: project.id,
        email: inviteEmail,
        role: inviteRole,
        productionAccess: inviteProdAccess,
      });
      if (res.error) {
        setInviteError(res.error);
      } else if (res.data) {
        setMembers((prev) => [...prev, res.data!]);
        setInviteEmail('');
        setInviteRole('developer');
        setInviteProdAccess(false);
      }
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Failed to invite member.');
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(memberId: string, role: 'admin' | 'developer' | 'viewer') {
    try {
      const res = await updateMember({ memberId, role });
      if (res.error) {
        window.alert(res.error);
        setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role: m.role } : m)));
      } else {
        setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
      }
    } catch (err) {
      window.alert('Failed to update role.');
    }
  }

  async function handleProdAccessChange(memberId: string, productionAccess: boolean) {
    try {
      const res = await updateMember({ memberId, productionAccess });
      if (res.error) {
        window.alert(res.error);
        setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, productionAccess: !productionAccess } : m)));
      } else {
        setMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, productionAccess } : m)));
      }
    } catch (err) {
      window.alert('Failed to update production access.');
    }
  }

  async function handleRemoveMember(memberId: string, memberName: string) {
    if (!window.confirm(`Remove ${memberName} from this project?`)) return;

    try {
      const res = await removeMember({ memberId });
      if (res.error) {
        window.alert(res.error);
      } else {
        setMembers((prev) => prev.filter((m) => m.id !== memberId));
      }
    } catch (err) {
      window.alert('Failed to remove member.');
    }
  }

  async function handleResendInvite(memberId: string) {
    try {
      const res = await resendInvitation(memberId);
      if (res.error) window.alert(res.error);
    } catch (err) {
      window.alert('Failed to resend invitation.');
    }
  }

  async function handleRotateKey() {
    setRotating(true);
    setRotationProgress({ current: 0, total: 1284 });

    // Simulate rotation progress
    const interval = setInterval(() => {
      setRotationProgress((prev) => {
        if (!prev) return prev;
        const next = prev.current + Math.floor(Math.random() * 50) + 10;
        if (next >= prev.total) {
          clearInterval(interval);
          return { ...prev, current: prev.total };
        }
        return { ...prev, current: next };
      });
    }, 100);

    try {
      // TODO: Call actual rotate master key action
      await new Promise((r) => setTimeout(r, 3000));
      setKeyHistory((prev) => [
        { keyId: `mk_2026_${String(Date.now()).slice(-2)}`, status: 'active', wrappedCount: 1284, rotatedAt: new Date(), completedAt: new Date() },
        ...prev.map((k) => ({ ...k, status: 'retired' as const })),
      ]);
    } catch (err) {
      window.alert('Failed to rotate master key.');
    } finally {
      setRotating(false);
      setRotationProgress(null);
    }
  }

  const filteredLogs = logs.filter((log) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesAction = log.action.toLowerCase().includes(q);
      const matchesKey = log.secretKeyName?.toLowerCase().includes(q) ?? false;
      const matchesProject = log.projectName?.toLowerCase().includes(q) ?? false;
      if (!matchesAction && !matchesKey && !matchesProject) return false;
    }
    if (actionFilter !== 'all' && log.action !== actionFilter) return false;
    if (envFilter !== 'all' && log.environment !== envFilter) return false;
    return true;
  });

  const uniqueActions = [...new Set(logs.map((l) => l.action).filter(Boolean))];
  const uniqueEnvs = [...new Set(logs.map((l) => l.environment).filter(Boolean))];

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Settings</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Team &amp; security</h1>
            <p className="mt-1 text-sm text-slate-400">Who can read production, and how the vault is keyed.</p>
          </div>
          <Link href={`/dashboard/${project.id}/secrets`} className="btn-ghost self-start sm:self-auto gap-1.5">
            <X className="h-4 w-4" />
            Back to vault
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1" role="tablist" aria-label="Settings sections">
          <Button
            variant={activeTab === 'members' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('members')}
            role="tab"
            aria-selected={activeTab === 'members'}
          >
            <UserPlus className="h-4 w-4" /> Members
          </Button>
          <Button
            variant={activeTab === 'encryption' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('encryption')}
            role="tab"
            aria-selected={activeTab === 'encryption'}
          >
            <KeyRound className="h-4 w-4" /> Encryption
          </Button>
          <Button
            variant={activeTab === 'audit' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('audit')}
            role="tab"
            aria-selected={activeTab === 'audit'}
          >
            <GitCompare className="h-4 w-4" /> Audit log
          </Button>
        </div>

        {activeTab === 'members' && (
          <section id="settings-members" className="panel mt-3 overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Members</h2>
              <span className="text-[11px] text-slate-400">{members.length} seats used</span>
            </div>

            <form onSubmit={handleInvite} className="border-b border-white/[0.07] px-4 py-4">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <div>
                  <label htmlFor="invite-email" className="label">Invite by email</label>
                  <Input
                    id="invite-email"
                    type="email"
                    className="field"
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                    disabled={inviting}
                  />
                </div>
                <div>
                  <label htmlFor="invite-role" className="label">Role</label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'admin' | 'developer' | 'viewer')}
                    className="field sm:w-40"
                    disabled={inviting}
                  >
                    <option value="developer">Developer</option>
                    <option value="admin">Admin</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inviteProdAccess}
                      onChange={(e) => setInviteProdAccess(e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30"
                      disabled={inviting}
                    />
                    Production access
                  </label>
                  <Button type="submit" disabled={inviting || !inviteEmail} className="btn-primary btn-sheen h-[38px] w-full px-4 text-sm sm:w-auto">
                    {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><UserPlus className="h-4 w-4" /> Invite</>}
                  </Button>
                </div>
              </div>
              {inviteError && <p className="mt-2 text-[11px] text-red-400" role="alert">{inviteError}</p>}
              <p className="mt-2 text-[11px] text-slate-400">Invites expire after 7 days and require 2FA on first sign-in.</p>
            </form>

            <div className="hidden items-center gap-4 px-4 py-2 text-[11px] uppercase tracking-wider text-slate-400 sm:flex">
              <span className="flex-1">Member</span>
              <span className="w-28">Role</span>
              <span className="w-24">Production</span>
              <span className="w-20"></span>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {members.map((member) => (
                <li key={member.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200">
                      {getInitials(member.user.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm text-slate-200">{member.user.name}</span>
                        {member.acceptedAt ? (
                          <span className="rounded bg-[#8CB5F8]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#8CB5F8]">2FA on</span>
                        ) : (
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">invite pending</span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-slate-400">{member.user.email}</span>
                    </span>
                  </div>
                  <span className="sm:w-28">
                    {member.acceptedAt ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value as 'admin' | 'developer' | 'viewer')}
                        className="field w-full py-1.5 text-xs"
                        aria-label={`Role for ${member.user.name}`}
                        disabled={member.role === 'owner'}
                      >
                        <option value="admin">Admin</option>
                        <option value="developer">Developer</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    ) : (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value as 'admin' | 'developer' | 'viewer')}
                        className="field w-full py-1.5 text-xs"
                        aria-label={`Role for ${member.user.name}`}
                      >
                        <option value="viewer">Viewer</option>
                        <option value="developer">Developer</option>
                      </select>
                    )}
                  </span>
                  <span className="w-24">
                    {member.acceptedAt ? (
                      <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={member.productionAccess}
                          onChange={(e) => handleProdAccessChange(member.id, e.target.checked)}
                          className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30"
                        />
                        {member.productionAccess ? 'Allowed' : 'Blocked'}
                      </label>
                    ) : (
                      <span className="text-xs text-slate-400">Blocked</span>
                    )}
                  </span>
                  <div className="flex items-center gap-2 sm:w-20">
                    {!member.acceptedAt && (
                      <Button variant="ghost" size="icon" onClick={() => handleResendInvite(member.id)} className="text-slate-400 hover:text-white" aria-label="Resend invitation">
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                    {member.role !== 'owner' && (
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveMember(member.id, member.user.name)} className="text-rose-400 hover:text-rose-300" aria-label={`Remove ${member.user.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    {member.role === 'owner' && (
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ROLE_PILL.owner}`}>Owner</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400">
              Production access is separate from role. Developers need it granted explicitly.
            </div>
          </section>
        )}

        {activeTab === 'encryption' && (
          <section id="settings-encryption" className="panel mt-3 overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Master key</h2>
              <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">active</span>
            </div>

            <div className="px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm text-slate-200">mk_2026_04</span>
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">AES-256-GCM</span>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Created</dt>
                  <dd className="mt-0.5 text-sm text-slate-200">04 Apr 2026</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Secrets wrapped</dt>
                  <dd className="mt-0.5 font-mono text-sm text-slate-200">1,284</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">Last rotation</dt>
                  <dd className="mt-0.5 text-sm text-slate-200">never</dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={handleRotateKey}
                  disabled={rotating}
                  className="gap-1.5"
                >
                  {rotating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><RotateCw className="h-4 w-4" /> Rotate master key</>}
                </Button>
                <span className="text-[11px] text-slate-400">Re-wraps every data key in the background. No downtime.</span>
              </div>

              {rotationProgress && (
                <div id="key-progress" className="mt-4 animate-slide-up">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Re-wrapping {rotationProgress.current} of {rotationProgress.total} data keys…</span>
                    <span className="font-mono text-slate-300">{Math.round((rotationProgress.current / rotationProgress.total) * 100)}%</span>
                  </div>
                  <div className="meter mt-2">
                    <div className="meter-fill" style={{ width: `${Math.round((rotationProgress.current / rotationProgress.total) * 100)}%` }}></div>
                  </div>
                </div>
              )}

              <div className="border-t border-white/[0.07] px-4 py-2 text-[11px] uppercase tracking-wider text-slate-400">
                Key history
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {keyHistory.map((key, index) => (
                  <li key={key.keyId} className="flex items-center justify-between gap-3 px-4 py-3 animate-slide-up" style={{ animationDelay: `${index * 50}ms` }}>
                    <span className="min-w-0">
                      <span className="block font-mono text-xs text-slate-200">{key.keyId}</span>
                      <span className="block text-[11px] text-slate-400">
                        {key.status === 'active' ? `In use since ${formatDate(key.rotatedAt)}` : `Retired · ${key.wrappedCount} keys re-wrapped`}
                      </span>
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      key.status === 'active' ? 'bg-emerald-400/10 text-emerald-200' : 'bg-white/5 text-slate-300'
                    }`}>
                      {key.status}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] leading-relaxed text-slate-400">
                Each secret keeps its own data key. Rotating the master key re-wraps those keys — values are never re-encrypted in bulk.
              </div>
            </div>
          </section>
        )}

        {activeTab === 'audit' && (
          <section id="settings-audit" className="panel mt-3 overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Audit log</h2>
              <Button variant="ghost" size="sm" className="gap-1.5">
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </div>

            <div className="grid gap-2 border-b border-white/[0.07] px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="audit-search"
                  type="search"
                  className="field pl-9"
                  placeholder="Search key, user or action…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search audit log"
                />
              </div>
              <select
                id="audit-action"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="field sm:w-40"
                aria-label="Filter by action"
              >
                <option value="all">All actions</option>
                {uniqueActions.map((action) => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
              <select
                id="audit-env"
                value={envFilter}
                onChange={(e) => setEnvFilter(e.target.value)}
                className="field sm:w-36"
                aria-label="Filter by environment"
              >
                <option value="all">All environments</option>
                {(uniqueEnvs.filter(Boolean) as Environment[]).map((env) => (
                  <option key={env} value={env}>{ENV_LABELS[env]}</option>
                ))}
              </select>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {filteredLogs.length === 0 ? (
                <li className="flex flex-col items-center justify-center py-12 text-center">
                  <Search className="h-10 w-10 text-slate-400/50" />
                  <p className="mt-3 text-sm text-slate-400">No audit entries match your filters.</p>
                </li>
              ) : (
                filteredLogs.slice(0, 50).map((log, index) => (
                  <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-3 animate-slide-up" style={{ animationDelay: `${index * 20}ms` }}>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          log.action === 'REVEAL_SECRET' ? 'bg-[#8CB5F8]/15 text-[#8CB5F8]' :
                          log.action === 'UPDATE_SECRET' ? 'bg-white/5 text-slate-300' :
                          log.action === 'CREATE_SECRET' ? 'bg-white/5 text-slate-300' :
                          'bg-white/5 text-slate-300'
                        }`}>
                          {log.action}
                        </span>
                        <span className="truncate font-mono text-[11px] text-slate-300">{log.secretKeyName || '—'}</span>
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {log.projectName || 'Unknown'} · {log.environment ? ENV_LABELS[log.environment] : 'N/A'}
                      </p>
                    </div>
                    <span className="flex-shrink-0 text-[11px] text-slate-400">{formatTimeAgo(log.createdAt)}</span>
                  </li>
                ))
              )}
            </ul>

            {filteredLogs.length > 50 && (
              <div className="border-t border-white/[0.07] px-4 py-3 text-center text-[11px] text-slate-400">
                Showing 50 of {filteredLogs.length} entries. <a href="#" className="underline hover:text-white">Load more</a>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}