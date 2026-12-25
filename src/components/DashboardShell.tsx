import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Mic2,
  Moon,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Logo } from './Logo.tsx';

export function DashboardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const {
    pathname,
    navigate,
    authReady,
    firebaseUser,
    profile,
    plan,
    availableCredits,
    theme,
    toggleTheme,
    signOutUser,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (authReady && !firebaseUser) {
      navigate('/login', { replace: true });
    }
  }, [authReady, firebaseUser, navigate]);

  if (!authReady || !firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7FA] dark:bg-[#08080D]">
        <div className="text-sm text-[#71717A] dark:text-[#A1A1AA]">Loading workspace...</div>
      </div>
    );
  }

  const navItems = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Create Content', to: '/dashboard/create', icon: Sparkles },
    { label: 'My Projects', to: '/dashboard/projects', icon: FolderKanban },
    { label: 'Favorites', to: '/dashboard/favorites', icon: Star },
    { label: 'Content Templates', to: '/dashboard/templates', icon: LayoutTemplate },
    { label: 'Brand Voice', to: '/dashboard/brand-voice', icon: Mic2 },
    { label: 'Subscription', to: '/dashboard/billing', icon: CreditCard },
    { label: 'Settings', to: '/dashboard/settings', icon: Settings },
    { label: 'Help & Support', to: '/dashboard/support', icon: HelpCircle },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ label: 'Admin Console', to: '/admin', icon: Shield });
  }

  const isActive = (to: string) =>
    to === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(to);

  const renderSidebarLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.to);
        return (
          <button
            key={item.to}
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate(item.to);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-[#8B5CF6]/15 text-[#7C3AED] dark:text-[#C4B5FD]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7FA] dark:bg-[#08080D] text-[#111118] dark:text-white">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-black/8 dark:border-white/8 bg-white dark:bg-[#101019]">
        <div className="h-16 px-5 flex items-center border-b border-black/8 dark:border-white/8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="cursor-pointer focus:outline-none"
          >
            <Logo />
          </button>
        </div>

        {renderSidebarLinks()}

        <div className="p-3 border-t border-black/8 dark:border-white/8 space-y-2">
          <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#151520] px-3.5 py-3 text-xs">
            <p className="font-medium text-[#111118] dark:text-white">{plan?.name ?? 'Free'} Plan</p>
            <p className="mt-1 font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
              {availableCredits} credit{availableCredits === 1 ? '' : 's'} remaining
            </p>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#EF4444] hover:bg-[#EF4444]/8 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#101019] h-full flex flex-col border-r border-white/10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-black/8 dark:border-white/8">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks()}
            <div className="p-3 border-t border-black/8 dark:border-white/8">
              <button
                type="button"
                onClick={signOutUser}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#EF4444]"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 border-b border-black/8 dark:border-white/8 bg-[#F7F7FA]/85 dark:bg-[#08080D]/85 glass-surface px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl border border-black/10 dark:border-white/10 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold truncate">{title}</h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA] pr-1">
              <span>{plan?.name ?? 'Free'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#111118] dark:text-white font-medium">
                {availableCredits} credits
              </span>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/create')}
              className="brand-gradient-bg inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Project</span>
            </button>
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-black/10 dark:border-white/15 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#8B5CF6]/20 text-[#8B5CF6] text-xs font-semibold flex items-center justify-center shrink-0">
                {(profile?.fullName ?? firebaseUser.email ?? 'U').slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
