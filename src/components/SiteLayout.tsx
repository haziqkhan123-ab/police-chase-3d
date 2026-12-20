import { ReactNode, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Play, X } from 'lucide-react';

export const CONTACT_EMAIL_PLACEHOLDER = 'contact@policechase3d.example';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
];

interface SiteLayoutProps {
  children: ReactNode;
  hideFooter?: boolean;
}

export function SiteLayout({ children, hideFooter = false }: SiteLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#070a0f] text-slate-100">
      {/* Clean 3-zone sticky top bar: Brand wordmark — 5 text links — 1 primary CTA */}
      <header className="sticky top-0 z-40 h-14 bg-[#070a0f]/95 border-b border-white/10">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-blue-400 transition-colors"
          >
            Police Chase 3D
          </Link>

          {/* Zone 2: Clean typography navigation links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `py-1 whitespace-nowrap shrink-0 border-b transition-colors ${
                    isActive
                      ? 'text-white border-red-500'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-blue-500/70'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/play"
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Now</span>
            </Link>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
              className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden bg-[#0a0f18] border-b border-white/12 px-4 py-3 flex flex-col gap-1"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600/20 text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      {!hideFooter && (
        <footer className="bg-[#05070b] border-t border-white/10 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-col md:flex-row justify-between gap-8">
              <div className="max-w-sm">
                <Link
                  to="/"
                  className="font-display text-lg font-bold tracking-tight text-white"
                >
                  Police Chase 3D
                </Link>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  High-speed 3D police pursuit driving game playable directly in modern desktop and mobile browsers.
                </p>
                <p className="text-xs text-slate-400 mt-3">
                  Contact:{' '}
                  <Link
                    to="/contact"
                    className="text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    {CONTACT_EMAIL_PLACEHOLDER}
                  </Link>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm">
                <Link to="/" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  Home
                </Link>
                <Link to="/play" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  Play Game
                </Link>
                <Link to="/about" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  About Us
                </Link>
                <Link to="/contact" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  Contact Us
                </Link>
                <Link to="/privacy" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="text-slate-300 hover:text-white transition-colors whitespace-nowrap">
                  Terms &amp; Conditions
                </Link>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
              <span>© {new Date().getFullYear()} Police Chase 3D. All rights reserved.</span>
              <span>Browser 3D Driving Game · No downloads required</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
