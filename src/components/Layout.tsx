import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Logo } from './Logo.tsx';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { navigate, firebaseUser, theme, toggleTheme, pathname } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Features', to: '/features' },
    { label: 'Demo', to: '/demo' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'FAQ', to: '/faq' },
    { label: 'Contact', to: '/contact' },
  ];

  const handleLink = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7FA] dark:bg-[#08080D] text-[#111118] dark:text-white">
      <header className="no-print sticky top-0 z-40 h-16 border-b border-black/8 dark:border-white/8 bg-[#F7F7FA]/85 dark:bg-[#08080D]/85 glass-surface">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleLink('/')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg cursor-pointer"
          >
            <Logo />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#52525B] dark:text-[#A1A1AA]">
            {navLinks.map((link) => (
              <button
                key={link.to}
                type="button"
                onClick={() => handleLink(link.to)}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#111118] dark:hover:text-white ${
                  pathname === link.to ? 'text-[#111118] dark:text-white underline underline-offset-8 decoration-[#8B5CF6]' : ''
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111118] dark:hover:text-white transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => handleLink(firebaseUser ? '/dashboard' : '/signup')}
              className="brand-gradient-bg px-4 py-2 text-sm font-semibold text-white rounded-xl hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              {firebaseUser ? 'Open Dashboard' : 'Start Creating Free'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Open menu"
            className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-b border-black/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#101019] px-4 py-4 flex flex-col gap-3">
            {navLinks.map((link) => (
              <button
                key={link.to}
                type="button"
                onClick={() => handleLink(link.to)}
                className="text-left py-2 text-sm font-medium text-[#111118] dark:text-white border-b border-black/5 dark:border-white/5 last:border-0"
              >
                {link.label}
              </button>
            ))}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 text-sm text-[#52525B] dark:text-[#A1A1AA]"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleLink(firebaseUser ? '/dashboard' : '/login')}
                className="text-sm font-medium text-[#8B5CF6]"
              >
                {firebaseUser ? 'Dashboard' : 'Login'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleLink(firebaseUser ? '/dashboard/create' : '/signup')}
              className="brand-gradient-bg w-full py-3 rounded-xl text-sm font-semibold text-white"
            >
              {firebaseUser ? 'Create Content' : 'Start Creating Free'}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="no-print border-t border-black/8 dark:border-white/8 bg-[#FFFFFF] dark:bg-[#101019]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <Logo />
            <p className="mt-3 text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              One Topic. Endless Content. Practical short-form planning for YouTube Shorts, Instagram Reels, and faceless creators.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-3">Product</h3>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
              <li><button type="button" onClick={() => handleLink('/features')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Features</button></li>
              <li><button type="button" onClick={() => handleLink('/demo')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Interactive Demo</button></li>
              <li><button type="button" onClick={() => handleLink('/pricing')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Pricing</button></li>
              <li><button type="button" onClick={() => handleLink('/faq')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">FAQ</button></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-3">Support</h3>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
              <li><button type="button" onClick={() => handleLink('/contact')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Contact</button></li>
              <li><button type="button" onClick={() => handleLink('/login')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Sign In</button></li>
              <li><button type="button" onClick={() => handleLink('/signup')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Create Free Account</button></li>
              <li><button type="button" onClick={() => handleLink('/responsible-ai')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Responsible AI Use</button></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-3">Legal</h3>
            <ul className="space-y-2 text-sm text-[#52525B] dark:text-[#A1A1AA]">
              <li><button type="button" onClick={() => handleLink('/privacy')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Privacy Policy</button></li>
              <li><button type="button" onClick={() => handleLink('/terms')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Terms of Service</button></li>
              <li><button type="button" onClick={() => handleLink('/refund')} className="hover:text-[#111118] dark:hover:text-white cursor-pointer">Refund Policy</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-black/8 dark:border-white/8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
            <span>© {new Date().getFullYear()} ncreate. All rights reserved.</span>
            <span>Editorial AI workspace — never promises guaranteed views, rankings, or monetization.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
