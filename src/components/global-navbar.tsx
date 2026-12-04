'use client';

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  Search,
  User,
  AlertCircle,
  Folder,
  FolderPlus,
  History,
  Moon,
  Lock,
  KeyRound,
  LockKeyhole,
  LockOpen,
} from "lucide-react";

export function GlobalNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const isAuthSection = [
    "/",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/lockout",
  ].includes(pathname);

  const isAccountSection =
    pathname.startsWith("/account") ||
    pathname.startsWith("/passkeys") ||
    pathname.startsWith("/recovery-codes") ||
    pathname.startsWith("/two-factor-reset") ||
    pathname.startsWith("/change-password") ||
    pathname.startsWith("/sessions") ||
    pathname.startsWith("/login-history");

  // Scroll-aware backdrop
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close profile popover on outside click
  useEffect(() => {
    if (!isProfileOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isProfileOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const workspaceNavItems = [
    { title: "Vault Dashboard", href: "/dashboard", icon: <Folder className="h-4 w-4" /> },
    { title: "Onboarding Guide", href: "/onboarding", icon: <FolderPlus className="h-4 w-4" /> },
    { title: "Notifications", href: "/notifications", icon: <AlertCircle className="h-4 w-4" /> },
    { title: "Security Alerts", href: "/security-alerts", icon: <AlertCircle className="h-4 w-4" /> },
  ];

  const accountNavItems = [
    { title: "Passkeys", href: "/passkeys", icon: <KeyRound className="h-4 w-4" /> },
    { title: "Recovery Codes", href: "/recovery-codes", icon: <LockKeyhole className="h-4 w-4" /> },
    { title: "Two-Factor Reset", href: "/two-factor-reset", icon: <LockOpen className="h-4 w-4" /> },
    { title: "Change Password", href: "/change-password", icon: <Lock className="h-4 w-4" /> },
    { title: "Active Sessions", href: "/sessions", icon: <Monitor className="h-4 w-4" /> },
    { title: "Login History", href: "/login-history", icon: <History className="h-4 w-4" /> },
    { title: "Notification Preferences", href: "/notification-preferences", icon: <Moon className="h-4 w-4" /> },
  ];

  const navItems = isAuthSection ? [] : isAccountSection ? accountNavItems : workspaceNavItems;

  // Sign in link: show on auth pages except /login
  const showSignIn = isAuthSection && pathname !== "/login";

  return (
    <div className="fixed inset-x-0 top-0 z-50 h-14 transition-all duration-200">
      {/* Top Navbar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 h-14 transition-all duration-200 ${
          scrolled
            ? "bg-[#05070B]/75 backdrop-blur-xl border-b border-white/[0.06]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-full max-w-5il items-center justify-between px-4 sm:px-6">
          {/* Left: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-2">
            {!isAuthSection && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-300 transition-colors hover:text-white md:hidden"
                aria-label="Menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
            <Link
              href={isAuthSection ? "/" : "/dashboard"}
              className="flex items-center gap-2.5 transition-colors hover:text-[#8CB5F8]"
            >
              <img
                src="/logo/symbol.svg"
                alt="Zentra Vault logo"
                width={20}
                height={20}
                className="flex-shrink-0"
              />
              <span className="text-sm font-medium tracking-tight">Zentra</span>
            </Link>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 md:gap-3">
            {/* Sign in - only on auth pages, hidden on /login */}
            {showSignIn && (
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition-colors hover-text-white"
              >
                Sign in
              </Link>
            )}

            {/* Search (Cmd/Ctrl + K) - always visible on non-auth pages */}
            {!isAuthSection && (
              <button
                type="button"
                className="hidden rounded-lg p-2 text-slate-400 transition-colors hover-text-white md:block"
                aria-label="Search (Cmd/Ctrl + K)"
                onClick={e => {
                  e.stopPropagation();
                  const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true });
                  document.dispatchEvent(event);
                }}
              >
                <Search className="h-4 w-4" />
              </button>
            )}

            {/* Notifications */}
            {!isAuthSection && (
              <Link
                href="/notifications"
                className="rounded-lg p-2 text-slate-400 transition-colors hover-text-white"
                aria-label="Notifications"
              >
                <AlertCircle className="h-4 w-4" />
              </Link>
            )}

            {/* Profile - desktop only */}
            {!isAuthSection && (
              <div className="relative hidden md:block" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-300 transition-colors hover-text-white"
                  aria-label="Profile"
                  aria-expanded={isProfileOpen}
                >
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </button>

                {/* Info Profile Popover */}
                {isProfileOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-64 bg-[#0B0F17]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl z-50 min-w"
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Close */}
                    <button
                      type="button"
                      onClick={() => setIsProfileOpen(false)}
                      className="absolute right-3 top-3 text-slate-400 transition-colors hover-text-white"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    {/* Account Info Header */}
                    <div className="px-4 py-3 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#1E293B] flex items-center justify-center text-white/60 font-medium">
                          U
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">User Name</p>
                          <p className="text-xs text-white/40">user@zentra.id</p>
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7C9CFF]" />
                        <span className="text-xs text-white/40">Secure</span>
                      </div>
                    </div>

                    {/* Security & Auth section */}
                    <div className="px-4 py-3 border-b border-white/10">
                      <p className="text-xs text-white/40 uppercase tracking-wider">Security & Auth</p>
                      <div className="flex flex-col gap-2 mt-2">
                        <a
                          href="/passkeys"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover:text-white transition-colors text-sm"
                        >
                          <Lock className="h-4 w-4" /> Passkeys
                        </a>
                        <a
                          href="/recovery-codes"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <LockKeyhole className="h-4 w-4" /> Recovery Codes
                        </a>
                        <a
                          href="/two-factor-reset"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <LockOpen className="h-4 w-4" /> Two-Factor Reset
                        </a>
                        <a
                          href="/change-password"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <Lock className="h-4 w-4" /> Change Password
                        </a>
                      </div>
                    </div>

                    {/* Sessions & Preferences section */}
                    <div className="px-4 py-3 border-b border-white/10">
                      <p className="text-xs text-white/40 uppercase tracking-wider">Sessions & Preferences</p>
                      <div className="flex flex-col gap-2 mt-2">
                        <a
                          href="/sessions"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <Monitor className="h-4 w-4" /> Active Sessions
                        </a>
                        <a
                          href="/login-history"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <History className="h-4 w-4" /> Login History
                        </a>
                        <a
                          href="/notification-preferences"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover-text-white transition-colors text-sm"
                        >
                          <Moon className="h-4 w-4" /> Notification Preferences
                        </a>
                      </div>
                    </div>

                    {/* Footer actions */}
                    <div className="px-4 py-3 border-t border-white/10">
                      <div className="flex flex-col gap-2">
                        <a
                          href="/delete-account"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-red-400 hover:text-red-300 transition-colors text-sm"
                        >
                          <Trash className="h-4 w-4" /> Delete Account
                        </a>
                        <a
                          href="/login"
                          className="flex items-center gap-2 px-2 py-1.5 rounded-md text-white/60 hover:text-white transition-colors text-sm"
                        >
                          <LogOut className="h-4 w-4" /> Sign Out
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile menu button (hidden on desktop) */}
            {!isAuthSection && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-300 transition-colors hover-text-white md:hidden"
                aria-label="Menu"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed inset-y-0 right-0 z-50 w-80 max-w-sm transform translate-x-0 overflow-y-auto bg-[#05070B]/95 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <span className="text-sm font-medium">Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-400 transition-colors hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="p-4">
              <div className="space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname === item.href
                        ? "bg-white/[0.06] text-white"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.title}</span>
                  </Link>
                ))}
              </div>

              <div className="my-4 border-t border-white/10" />

              <button
                type="button"
                onClick={() => {
                  router.push("/login");
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 transition-colors hover:text-red-300"
              >
                Sign Out
                <LogOut className="h-4 w-4" />
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}