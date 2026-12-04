import { useState } from 'react';
import { Menu, RefreshCw, X } from 'lucide-react';
import type { HealthResponse } from '../types/api';

export type BackendStatus = 'checking' | 'ready' | 'degraded' | 'offline';

interface NavbarProps {
  status: BackendStatus;
  health: HealthResponse | null;
  onRefreshHealth: () => void;
}

const NAV_LINKS = [
  { href: '#analyzer', label: 'Analyzer' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#supported-fruits', label: 'Supported Fruits' },
  { href: '#limitations', label: 'Limitations' },
];

export function Navbar({ status, health, onRefreshHealth }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const statusConfig = {
    checking: {
      dotClass: 'bg-amber-500 animate-pulse',
      pillClass: 'border-[#E4E2DC] bg-white text-[#112A1F]/70',
      label: 'Checking API…',
    },
    ready: {
      dotClass: 'bg-[#84CC16]',
      pillClass: 'border-[#D9E5D6] bg-[#F2F7F0] text-[#163829]',
      label: health ? `Model v${health.model_version} Ready` : 'API Ready',
    },
    degraded: {
      dotClass: 'bg-amber-600',
      pillClass: 'border-amber-200 bg-amber-50 text-amber-900',
      label: 'Model Not Loaded',
    },
    offline: {
      dotClass: 'bg-stone-400',
      pillClass: 'border-[#E4E2DC] bg-[#F2F0EA] text-[#112A1F]/75',
      label: 'API Offline',
    },
  }[status];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E2DC] bg-[#F8F7F4]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#"
          className="group flex items-center gap-2.5 text-[#112A1F] focus-visible:rounded-md"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#112A1F] text-[#A3E635] shadow-xs transition-transform duration-200 group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                d="M19.5 4.5C13.5 4.5 7.5 8 5.5 14.5C4.8 16.8 5 18.8 5.5 19.5C6.2 20 8.2 20.2 10.5 19.5C17 17.5 20.5 11.5 19.5 4.5Z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5.5 19.5L13.5 11.5"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-serif text-lg font-semibold tracking-tight text-[#112A1F]">
              FreshGuard <span className="font-sans text-xs font-semibold uppercase tracking-widest text-[#4D7C0F]">AI</span>
            </span>
            <span className="hidden text-[11px] text-[#112A1F]/55 sm:block">
              Produce Freshness Vision
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#112A1F]/75 transition-colors hover:text-[#112A1F]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Health Status + Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefreshHealth}
            title="Check backend API health"
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-90 ${statusConfig.pillClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusConfig.dotClass}`} aria-hidden="true" />
            <span>{statusConfig.label}</span>
            <RefreshCw
              className={`h-3 w-3 opacity-60 ${status === 'checking' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DC] bg-white text-[#112A1F] transition-colors hover:bg-[#F2F0EA] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E4E2DC] bg-[#F8F7F4] px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#112A1F]/80 transition-colors hover:bg-[#F2F0EA] hover:text-[#112A1F]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
