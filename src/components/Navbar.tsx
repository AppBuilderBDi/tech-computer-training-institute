import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Globe, Menu, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useInstitute } from '../contexts/InstituteContext';
import { getPublicAssetUrl } from '../lib/supabase';

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { user, isAdmin, signOut } = useAuth();
  const { settings } = useInstitute();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const logoUrl =
    getPublicAssetUrl(settings.logo_path) ||
    '/src/assets/images/institute_emblem_1796302521612.jpg';

  const primaryCtaPath = user ? (isAdmin ? '/admin' : '/dashboard') : '/login';
  const primaryCtaLabel = user
    ? isAdmin
      ? t.nav.adminPanel
      : t.nav.studentPortal
    : t.nav.login;

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/#courses', label: t.nav.courses },
    { to: '/verify', label: t.nav.verify },
    { to: '/apply', label: t.nav.apply },
  ];

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to === '/#courses') {
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    navigate(to);
  };

  return (
    <div className="sticky top-0 z-40 no-print bg-white border-b border-slate-200">
      {/* Subtle institutional utility bar for language switching and official name */}
      <div className="bg-[#0B1F3A] text-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <p className="truncate font-medium tracking-wide">
            {lang === 'bn' ? settings.name_bn : settings.name_en}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="inline-flex items-center gap-1 text-slate-200"
              role="group"
              aria-label="Language switcher"
            >
              <Globe className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-[#0B1F3A]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-white text-[#0B1F3A]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Zone Top Bar */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title */}
        <Link
          to="/"
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B1F3A] rounded"
        >
          <img
            src={logoUrl}
            alt={settings.name_en}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded object-cover border border-slate-200 shrink-0"
          />
          <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0">
            {lang === 'bn' ? settings.name_bn : t.brandShort}
          </span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleNavClick(item.to)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#B8860B] text-[#0B1F3A] font-semibold'
                    : 'border-transparent hover:text-[#0B1F3A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {user && isAdmin && (
            <Link
              to="/dashboard"
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/dashboard'
                  ? 'border-[#B8860B] text-[#0B1F3A] font-semibold'
                  : 'border-transparent hover:text-[#0B1F3A]'
              }`}
            >
              {t.nav.studentPortal}
            </Link>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={primaryCtaPath}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold tracking-wide text-white bg-[#0B1F3A] hover:bg-[#102A4C] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {primaryCtaLabel}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => handleNavClick(item.to)}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to={primaryCtaPath}
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md"
            >
              {primaryCtaLabel}
            </Link>
            {!user && (
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 text-sm font-medium text-[#0B1F3A] border border-slate-300 rounded-md"
              >
                {t.nav.register}
              </Link>
            )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  signOut();
                }}
                className="w-full text-center px-4 py-2 text-sm font-medium text-rose-700 border border-rose-200 rounded-md cursor-pointer"
              >
                {t.nav.logout}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
