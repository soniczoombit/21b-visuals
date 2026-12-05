import React, { useEffect, useState } from 'react';
import { Menu, X, ArrowUpRight, ArrowLeft, Instagram, Mail } from 'lucide-react';
import { studioConfig } from '../config/studioConfig';

export default function Navbar({ currentPath = '/', onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = React.useRef(null);
  const isHome = currentPath === '/';

  useEffect(() => {
    if (!menuOpen) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onWheelLock = (e) => {
      const el = drawerRef.current;
      if (!el || el.scrollHeight <= el.clientHeight + 1) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheelLock, { passive: false });
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheelLock);
    };
  }, [menuOpen]);

  const handleNav = (route, href) => {
    setMenuOpen(false);
    if (onNavigate) {
      onNavigate(route, href);
    } else if (href?.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <header
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-2 pointer-events-none px-4 sm:px-9"
        style={{
          paddingTop: 'max(0.875rem, env(safe-area-inset-top))',
          paddingBottom: '0.75rem',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Adaptive Frosted Capsule Brand Pill */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/', '#opening');
          }}
          className="pointer-events-auto group inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#0a0a0d]/85 backdrop-blur-md border border-white/15 shadow-[0_8px_28px_rgba(0,0,0,0.4)] select-none shrink-0"
        >
          <img
            src={studioConfig.logoWhiteSrc}
            alt={studioConfig.productionName}
            className="h-5 sm:h-7 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </a>

        {/* High-Contrast Top-Right Pill Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!isHome && (
            <button
              type="button"
              onClick={() => handleNav('/', '#portfolio')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#12141B]/85 backdrop-blur-md text-[#F4F1EA] border border-white/20 text-[11px] sm:text-sm font-medium tracking-tight hover:border-white/55 transition-all duration-300 shadow-[0_8px_28px_rgba(0,0,0,0.28)] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft size={14} className="shrink-0" />
              <span className={currentPath !== '/enquire' ? 'hidden min-[400px]:inline' : ''}>
                Showcase
              </span>
            </button>
          )}
          {currentPath !== '/enquire' && (
            <button
              type="button"
              onClick={() => handleNav('/enquire')}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#F4F1EA] text-[#121318] border border-[#121318]/10 text-[11px] sm:text-sm font-semibold tracking-tight hover:bg-[#E04F2D] hover:text-white transition-all duration-300 shadow-[0_8px_28px_rgba(0,0,0,0.28)] cursor-pointer whitespace-nowrap"
            >
              {studioConfig.headerCta}
            </button>
          )}
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#12141B]/85 backdrop-blur-md text-[#F6F4EE] border border-white/20 flex items-center justify-center hover:bg-[#E04F2D] hover:border-[#E04F2D] transition-all duration-300 shadow-[0_8px_28px_rgba(0,0,0,0.28)] cursor-pointer shrink-0"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Fullscreen Studio Navigation Drawer (scrollable for short landscape phones) */}
      {menuOpen && (
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          data-lenis-prevent
          className="fixed inset-0 z-40 h-viewport bg-[#08090c]/96 backdrop-blur-md overflow-y-auto overscroll-contain flex flex-col justify-between px-5 sm:px-14"
          style={{
            paddingTop: 'max(5.25rem, calc(env(safe-area-inset-top) + 4.25rem))',
            paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
          }}
        >
          <div className="max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center my-auto py-2">
            <nav className="md:col-span-7 flex flex-col min-w-0">
              <div className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.26em] text-[#C89B54] mb-4 sm:mb-5">
                <span className="w-5 h-px bg-[#C89B54]/70" />
                <span>Navigation</span>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {studioConfig.navLinks.map((link) => {
                  const [numPart, titlePart] = link.label.includes('·')
                    ? link.label.split('·').map((s) => s.trim())
                    : ['', link.label];
                  return (
                    <a
                      key={link.label}
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(link.route || '/', link.href);
                      }}
                      className="group flex items-center justify-between py-4 sm:py-5 transition-colors"
                    >
                      <div className="flex items-baseline gap-3 sm:gap-6 min-w-0">
                        {numPart && (
                          <span className="text-[11px] sm:text-xs font-medium tracking-[0.2em] text-[#C89B54]/80 group-hover:text-[#C89B54] transition-colors shrink-0">
                            {numPart}
                          </span>
                        )}
                        <span className="text-[clamp(1.125rem,4.5vw,1.55rem)] md:text-[clamp(1.35rem,2.6vw,2.25rem)] font-semibold tracking-tight text-[#F4F1EA] group-hover:text-white group-hover:translate-x-1.5 transition-all duration-300 whitespace-nowrap">
                          {titlePart}
                        </span>
                      </div>

                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/15 group-hover:border-[#F4F1EA] group-hover:bg-[#F4F1EA] group-hover:text-[#08090c] flex items-center justify-center text-white/55 transition-all duration-300 shrink-0 ml-3 sm:ml-4">
                        <ArrowUpRight size={15} />
                      </span>
                    </a>
                  );
                })}
              </div>
            </nav>

            <div className="md:col-span-5 flex flex-col gap-5 sm:gap-6 md:pl-8 md:border-l md:border-white/10">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#8E939E] mb-2">
                  Director & Photographer
                </p>
                <p
                  className="text-2xl sm:text-3xl font-normal italic text-[#F4F1EA]"
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                >
                  {studioConfig.clientName}
                </p>
                <p className="text-xs text-[#9AA0AE] mt-1 tracking-wide">
                  {studioConfig.location}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#8E939E]">
                  Connect
                </p>

                <a
                  href={`mailto:${studioConfig.email}`}
                  className="group flex items-center justify-between px-4 py-3 rounded-lg bg-white/[0.04] border border-white/10 hover:border-[#C89B54]/60 hover:bg-white/[0.07] transition-all"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-[#F4F1EA]">
                    <Mail size={15} className="text-[#C89B54]" />
                    <span>{studioConfig.email}</span>
                  </span>
                  <ArrowUpRight size={14} className="text-white/45 group-hover:text-white transition-colors" />
                </a>

                {studioConfig.socials.map((soc) => (
                  <a
                    key={soc.handle}
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between px-4 py-3 rounded-lg bg-white/[0.04] border border-white/10 hover:border-[#C89B54]/60 hover:bg-white/[0.07] transition-all"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-[#F4F1EA]">
                      <Instagram size={15} className="text-[#E04F2D]" />
                      <span>{soc.handle}</span>
                    </span>
                    <ArrowUpRight size={14} className="text-white/45 group-hover:text-white transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-[11px] uppercase tracking-[0.18em] text-[#8E939E] border-t border-white/10 pt-5">
            <span>
              © {new Date().getFullYear()} {studioConfig.productionName}
            </span>
            <span>{studioConfig.tagline}</span>
          </div>
        </div>
      )}
    </>
  );
}
