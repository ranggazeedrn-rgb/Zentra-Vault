'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search,
  Folder,
  KeyRound,
  Plus,
  Upload,
  GitCompare,
  ChevronRight,
  X,
  Settings,
  Shield,
  Download,
  Terminal,
  Users,
  Clock,
  Link2,
  Key as KeyIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getProjects } from '@/actions/projects';
import { getSecrets } from '@/actions/secrets';
import type { Environment } from '@/db/schema';
import type { SecretListItem } from '@/actions/secrets';

interface PaletteItem {
  id: string;
  type: 'project' | 'secret' | 'action';
  title: string;
  description: string;
  icon: React.ReactNode;
  href?: string;
  action?: () => void;
  keywords: string[];
}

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

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [items, setItems] = useState<PaletteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);

  // Load data for palette
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [projectsRes, secretsRes] = await Promise.all([
          fetch('/api/palette/projects').then(r => r.json()),
          fetch('/api/palette/secrets').then(r => r.json()),
        ]);

        const allItems: PaletteItem[] = [];

        // Add projects
        if (projectsRes.projects) {
          for (const project of projectsRes.projects) {
            allItems.push({
              id: `project-${project.id}`,
              type: 'project',
              title: project.name,
              description: `${project.secretsCount} secrets`,
              icon: <Folder className="h-4 w-4 flex-shrink-0 text-slate-400" />,
              href: `/dashboard/${project.id}/secrets`,
              keywords: [project.name, project.slug, 'project', 'vault'],
            });
          }
        }

        // Add secrets
        if (secretsRes.secrets) {
          for (const secret of secretsRes.secrets) {
            const env = secret.environment as Environment;
            allItems.push({
              id: `secret-${secret.id}`,
              type: 'secret',
              title: secret.keyName,
              description: ENV_LABELS[env],
              icon: <KeyRound className="h-4 w-4 flex-shrink-0 text-slate-400" />,
              href: `/dashboard/${secret.projectId}/secrets/${secret.id}`,
              keywords: [secret.keyName, secret.environment, 'secret', 'key'],
            });
          }
        }

        // Add actions
        const currentProjectId = pathname.match(/\/dashboard\/([^/]+)/)?.[1];
        allItems.push(
          {
            id: 'action-new-secret',
            type: 'action',
            title: 'New secret',
            description: 'create',
            icon: <Plus className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/secrets/new`);
              }
            },
            keywords: ['new', 'create', 'add', 'secret', 'key'],
          },
          {
            id: 'action-import',
            type: 'action',
            title: 'Import .env',
            description: 'import',
            icon: <Upload className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/secrets/import`);
              }
            },
            keywords: ['import', 'env', 'upload', 'file'],
          },
          {
            id: 'action-compare',
            type: 'action',
            title: 'Compare environments',
            description: 'review',
            icon: <GitCompare className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/secrets/compare`);
              }
            },
            keywords: ['compare', 'diff', 'environment', 'review'],
          },
          {
            id: 'action-clone',
            type: 'action',
            title: 'Clone environment',
            description: 'duplicate',
            icon: <GitCompare className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/secrets/clone`);
              }
            },
            keywords: ['clone', 'duplicate', 'copy', 'environment'],
          },
          {
            id: 'action-share',
            type: 'action',
            title: 'Share secret',
            description: 'link',
            icon: <Link2 className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/share`);
              }
            },
            keywords: ['share', 'link', 'send', 'secret'],
          },
          {
            id: 'action-settings',
            type: 'action',
            title: 'Project settings',
            description: 'configure',
            icon: <Settings className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/settings`);
              }
            },
            keywords: ['settings', 'team', 'members', 'config'],
          },
          {
            id: 'action-tokens',
            type: 'action',
            title: 'API tokens',
            description: 'cli',
            icon: <Terminal className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/tokens`);
              }
            },
            keywords: ['token', 'api', 'cli', 'service'],
          },
          {
            id: 'action-backup',
            type: 'action',
            title: 'Backup vault',
            description: 'export',
            icon: <Download className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/backup`);
              }
            },
            keywords: ['backup', 'export', 'restore', 'encrypt'],
          },
          {
            id: 'action-approvals',
            type: 'action',
            title: 'Approvals',
            description: 'review',
            icon: <Shield className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => {
              if (currentProjectId) {
                router.push(`/dashboard/${currentProjectId}/approvals`);
              }
            },
            keywords: ['approval', 'review', 'production', 'pending'],
          },
          {
            id: 'action-dashboard',
            type: 'action',
            title: 'Go to dashboard',
            description: 'home',
            icon: <Folder className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => router.push('/dashboard'),
            keywords: ['dashboard', 'home', 'projects', 'list'],
          },
          {
            id: 'action-account',
            type: 'action',
            title: 'Account settings',
            description: 'profile',
            icon: <Users className="h-4 w-4 flex-shrink-0 text-slate-400" />,
            action: () => router.push('/account'),
            keywords: ['account', 'profile', 'password', '2fa', 'security'],
          },
        );

        setItems(allItems);
      } catch (err) {
        console.error('Failed to load palette data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [pathname, router]);

  // Filter items based on query
  const filteredItems = items.filter((item) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  // Group items by type
  const groupedItems = {
    projects: filteredItems.filter((i) => i.type === 'project'),
    secrets: filteredItems.filter((i) => i.type === 'secret'),
    actions: filteredItems.filter((i) => i.type === 'action'),
  };

  // Handle keyboard
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Open with Cmd/Ctrl + K
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
          setQuery('');
          setSelectedIndex(0);
        }
      }

      if (!isOpen) return;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          closePalette();
          break;
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredItems[selectedIndex]) {
            executeItem(filteredItems[selectedIndex]);
          }
          break;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredItems, selectedIndex]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Scroll selected item into view
  useEffect(() => {
    if (!isOpen) return;
    const itemElements = itemsRef.current?.querySelectorAll('[data-palette-item]');
    const selectedElement = itemElements?.[selectedIndex];
    if (selectedElement) {
      selectedElement.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, isOpen]);

  function closePalette() {
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(0);
  }

  function executeItem(item: PaletteItem) {
    if (item.action) {
      item.action();
    } else if (item.href) {
      router.push(item.href);
    }
    closePalette();
  }

  function handleItemClick(item: PaletteItem) {
    executeItem(item);
  }

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-start justify-center pt-16 px-4"
      onClick={closePalette}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="panel w-full max-w-lg overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
          <Search className="h-4 w-4 flex-shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            id="palette-input"
            type="text"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
            placeholder="Search projects, secrets and actions…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            autoComplete="off"
          />
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">esc</kbd>
        </div>

        <div ref={itemsRef} id="palette-results" className="max-h-80 overflow-y-auto px-2 pb-2">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin border-2 border-[#8CB5F8] border-t-transparent rounded-full" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="px-3 py-8 text-center text-slate-400">
              <X className="h-8 w-8 mx-auto text-slate-400/50" />
              <p className="mt-2 text-sm">No results for "{query}"</p>
            </div>
          ) : (
            <>
              {groupedItems.projects.length > 0 && (
                <div className="mt-2">
                  <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-slate-400">Projects</p>
                  {groupedItems.projects.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      data-palette-item
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                        filteredItems[selectedIndex]?.id === item.id
                          ? 'bg-white/[0.06]'
                          : 'hover:bg-white/[0.06]'
                      }`}
                      onClick={() => handleItemClick(item)}
                      onMouseEnter={() => setSelectedIndex(filteredItems.findIndex(i => i.id === item.id))}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon}
                        <span className="truncate text-sm text-slate-200">{item.title}</span>
                      </span>
                      <span className="flex-shrink-0 text-[11px] text-slate-400">{item.description}</span>
                    </button>
                  ))}
                </div>
              )}

              {groupedItems.secrets.length > 0 && (
                <div className="mt-2">
                  <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-slate-400">Secrets</p>
                  {groupedItems.secrets.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-palette-item
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                        filteredItems[selectedIndex]?.id === item.id
                          ? 'bg-white/[0.06]'
                          : 'hover:bg-white/[0.06]'
                      }`}
                      onClick={() => handleItemClick(item)}
                      onMouseEnter={() => setSelectedIndex(filteredItems.findIndex(i => i.id === item.id))}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon}
                        <span className="truncate text-sm text-slate-200">{item.title}</span>
                      </span>
                      <span className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${ENV_PILL[item.description as keyof typeof ENV_PILL]}`}>
                        {item.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {groupedItems.actions.length > 0 && (
                <div className="mt-2">
                  <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-slate-400">Actions</p>
                  {groupedItems.actions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-palette-item
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                        filteredItems[selectedIndex]?.id === item.id
                          ? 'bg-white/[0.06]'
                          : 'hover:bg-white/[0.06]'
                      }`}
                      onClick={() => handleItemClick(item)}
                      onMouseEnter={() => setSelectedIndex(filteredItems.findIndex(i => i.id === item.id))}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon}
                        <span className="truncate text-sm text-slate-200">{item.title}</span>
                      </span>
                      <span className="flex-shrink-0 text-[11px] text-slate-400">{item.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.07] px-4 py-2 text-[11px] text-slate-400">
          <span>
            <kbd className="rounded border border-white/10 px-1 py-0.5 font-mono text-[10px]">↑</kbd>
            <kbd className="rounded border border-white/10 px-1 py-0.5 font-mono text-[10px]">↓</kbd>
            move
          </span>
          <span>
            <kbd className="rounded border border-white/10 px-1 py-0.5 font-mono text-[10px]">↵</kbd>
            open
          </span>
          <span className="ml-auto">Nothing leaves this vault</span>
        </div>
      </div>
    </div>
  );
}