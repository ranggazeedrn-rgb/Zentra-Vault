'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import CommandPalette from '@/components/command-palette';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, Shield, LogOut, Search, User, Settings, Mail, Lock, Key, Monitor, Moon, Sun, Mail as MailIcon, AlertCircle, Folder, FolderPlus, History, Eye, EyeOff, Check, Copy, Download, Upload, GitCompare, ChevronRight, X as XIcon, Settings as SettingsIcon, Shield as ShieldIcon, Users, KeyRound, LockKeyhole, LockOpen, Link2, Terminal, LogOut as LogOutIcon, Menu as MenuIcon } from 'lucide-react';

import { getProjects } from '@/actions/projects';

// useToast removed — state notifikasi dikelola secara lokal jika diperlukan

interface NavItem {
  title: string;
  href: string;
  description?: string;
  icon: React.ReactNode;
  section: 'workspace' | 'account';
}

export function GlobalNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(0);

  // Determine active section based on pathname
  const isAccountSection = pathname.startsWith('/account');
  const isDashboardSection = pathname.startsWith('/dashboard');
  const projectIdMatch = pathname.match(/\/dashboard\/([^/]+)/);
  const currentProjectId = projectIdMatch ? projectIdMatch[1] : null;

  // Close mobile menu when navigating
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'A' || target.closest('a')) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [mobileMenuOpen]);

  // Notification count - simplified
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const updateCount = async () => {
      try {
        const res = await fetch('/api/notifications/count');
        if (res.ok) {
          const data = await res.json();
          setNotificationsCount(data.count || 0);
        }
      } catch (e) {
        setNotificationsCount(0);
      }
      timeout = setTimeout(updateCount, 60000);
    };
    updateCount();
    return () => clearTimeout(timeout);
  }, []);

  // Nav items grouped by section
  const workspaceNavItems: NavItem[] = [
    { title: 'Vault Dashboard', href: '/dashboard', description: 'Overview', icon: <Folder />, section: 'workspace' },
    { title: 'Import .env', href: '/dashboard/${projectId}/secrets/import', description: '', icon: <Upload />, section: 'workspace' },
    { title: 'Compare Environments', href: '/dashboard/${projectId}/secrets/compare', description: '', icon: <GitCompare />, section: 'workspace' },
    { title: 'Clone Environment', href: '/dashboard/${projectId}/secrets/clone', description: '', icon: <GitCompare />, section: 'workspace' },
    { title: 'Share Links', href: '/dashboard/${projectId}/share', description: '', icon: <Link2 />, section: 'workspace' },
    { title: 'Approvals', href: '/dashboard/${projectId}/approvals', description: '', icon: <Shield />, section: 'workspace' },
    { title: 'API Tokens', href: '/dashboard/${projectId}/tokens', description: '', icon: <Terminal />, section: 'workspace' },
    { title: 'Webhooks', href: '/dashboard/${projectId}/webhooks', description: '', icon: <Monitor />, section: 'workspace' },
    { title: 'Encrypted Backup', href: '/dashboard/${projectId}/backup', description: '', icon: <Download />, section: 'workspace' },
    { title: 'Project & Team Settings', href: '/dashboard/${projectId}/settings', description: '', icon: <Settings />, section: 'workspace' },
  ];

  const accountNavItems: NavItem[] = [
    { title: 'Account Overview', href: '/account', description: '', icon: <User />, section: 'account' },
    { title: 'Change Email', href: '/change-email', description: '', icon: <Mail />, section: 'account' },
    { title: 'Change Password', href: '/change-password', description: '', icon: <Lock />, section: 'account' },
    { title: 'Active Sessions', href: '/sessions', description: '', icon: <Monitor />, section: 'account' },
    { title: 'Login History', href: '/login-history', description: '', icon: <History />, section: 'account' },
    { title: 'Passkeys', href: '/passkeys', description: '', icon: <KeyRound />, section: 'account' },
    { title: 'Recovery Codes', href: '/recovery-codes', description: '', icon: <LockKeyhole />, section: 'account' },
    { title: 'Two-Factor Reset', href: '/two-factor-reset', description: '', icon: <LockOpen />, section: 'account' },
    { title: 'Security Alerts', href: '/security-alerts', description: '', icon: <AlertCircle />, section: 'account' },
    { title: 'Notification Preferences', href: '/notification-preferences', description: '', icon: <Moon />, section: 'account' },
    { title: 'Notifications Inbox', href: '/notifications', description: '', icon: <Sun />, section: 'account' },
    { title: 'Onboarding Guide', href: '/onboarding', description: '', icon: <FolderPlus />, section: 'account' },
    { title: 'Delete Account', href: '/delete-account', description: '', icon: <XIcon />, section: 'account' },
  ];

  const getNavItems = () => isAccountSection ? accountNavItems : workspaceNavItems;

  const navItems = getNavItems();

  // Filter nav items to only those relevant to current project context
  const filteredNavItems = navItems.filter(item => {
    // Items with ${projectId} placeholder need project context
    if (item.href.includes('${projectId}')) {
      return currentProjectId !== null;
    }
    return true;
  });

  return (
    <div className="fixed inset-x-0 top-0 z-50">
      {/* Top Navbar */}
      <header className="fixed inset-x-0 top-0 left-0 z-50 flex h-16 items-center justify-between px-4 border-b border-white/10 bg-black/30 backdrop-filter blur-lg transition-colors duraction-300">
        <div className="flex items-center gap-3">
          {/* Hamburger Menu (mobile only) */}
          {pathname.startsWith('/dashboard') || pathname.startsWith('/account') || pathname === '/'}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden flex items-center gap-2 rounded-lg px-3 py-1.5 text-slate-300 hover:text-white transition-colors"
            aria-label="Menu"
          >
            <Menu className="h-4 w-4" aria-hidden />
          </button>

          {/* Logo + Zentra Text */}
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 group-hover:text-[#8CB5F8] transition-colors"
            onClick={() => {
              if (mobileMenuOpen) setMobileMenuOpen(false);
            }}
          >
            <img
              src="/logo/symbol.svg"
              alt="Zentra Vault logo"
              width="24"
              height="24"
              className="flex-shrink-0"
            />
            <span className="text-sm font-semibold tracking-tight">Zentra</span>
          </Link>
        </div>

        {/* Right-side actions: Search, Notifications, Account */}
        <div className="flex items-center gap-2 md:gap-4">
          {/* Search (Cmd/Ctrl + K) - opens command palette */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="md:hidden rounded-lg px-2.5 py-1.5 text-slate-400 hover:text-white transition-colors"
            aria-label="Search (Cmd/Ctrl + K)"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>

          {/* Notifications */}
          <button
            type="button"
            className="relative rounded-lg px-2.5 py-1.5 text-slate-400 hover:text-white transition-colors"
            aria-label="Notifications"
          >
            <AlertCircle className="h-4 w-4" aria-hidden />
            {notificationsCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 rounded-full bg-[#8CB5F8] w-2 h-2 text-xs text-white"
              >
                {notificationsCount > 99 ? '99+' : notificationsCount}
              </span>
            )}
          </button>

          {/* Account / Profile */}
          <div className="relative hidden md:block rounded-lg px-3 py-1.5 text-slate-300 hover:text-white transition-colors">
            <User className="h-4 w-4 mr-1.5" aria-hidden />
            Account
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {mobileMenuOpen && (
        <div
          className="fixed inset-y-0 right-0 w-80 max-w-sm z-50 bg-black/80 backdrop-blur-xl transform translate-x-full transition-transform duration-300 ease-out overflow-y-auto"
          role="dialog" aria-modal={true}
          aria-label="Menu drawer"
        >
          <div className="h-16 border-b border-white/10 flex items-center px-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-2 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <nav className="p-4 space-y-2">
            {/* Section headers & items */}
            {navItems.map((item, index) => (
              <Link
                key={index}
                href={item.href.replace('${projectId}', currentProjectId || '')}
                className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  pathname === item.href.replace('${projectId}', currentProjectId || '') 
                    ? 'bg-white/5 text-white' 
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
                onClick={() => setMobileMenuOpen(false)}
                aria-label={item.title}
              >
                <div className="flex items-center gap-2.5">
                  {item.icon}
                  <span className="truncate">{item.title}</span>
                </div>
                {item.description && (
                  <span className="text-[10px] uppercase tracking-wider ml-auto text-slate-500">{item.description}</span>
                )}
              </Link>
            ))}

            {/* Divider */}
            <div className="border-t border-white/10 my-4"></div>

            {/* Sign Out at bottom */}
            <button
              type="button"
              onClick={() => {
                // Sign out logic
                router.push('/login');
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:text-red-300 transition-colors"
            >
              Sign Out
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </nav>
        </div>
      )}

      {/* Command Palette (Command Palette / Cmd/Ctrl + K) - mobile overlay */}
      {searchOpen && pathname.startsWith('/dashboard') && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
          onClick={() => setSearchOpen(false)}
          aria-hidden="true"
        />
      )}

      {searchOpen && pathname.startsWith('/dashboard') && (
        <div
          className="fixed inset-0 right-0 w-full max-w-sm z-50 bg-black/80 backdrop-blur-xl transform translate-x-full transition-transform duration-300 ease-out overflow-y-auto"
        >
          <CommandPalette />
        </div>
      )}
    </div>
  );
}