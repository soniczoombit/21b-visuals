import React, { useEffect, useMemo, useState } from 'react';
import {
  Aperture,
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
} from 'lucide-react';
import { studioConfig } from '../config/studioConfig';

export default function CampaignPage({ categoryId, onNavigate }) {
  const themes = studioConfig.categoryThemes;
  const themeIdx = Math.max(
    0,
    themes.findIndex((t) => t.id === categoryId)
  );
  const category = themes[themeIdx];
  const prevCategory = themes[(themeIdx - 1 + themes.length) % themes.length];
  const nextCategory = themes[(themeIdx + 1) % themes.length];

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [touchStartX, setTouchStartX] = useState(null);

  // Collect verified works for this category (plus additional verified Porsche stills for automotive, deduplicated)
  const campaignFrames = useMemo(() => {
    const baseItems = studioConfig.portfolioItems.filter(
      (item) => item.category === category.id
    );
    if (category.id !== 'automotive') return baseItems;

    const existingSrc = new Set(baseItems.map((i) => i.imageSrc));
    const extraPorsche = (studioConfig.porscheLoopSlides || [])
      .filter((s) => !existingSrc.has(s.src))
      .map((s, idx) => ({
        id: `auto-porsche-extra-${idx}`,
        title: s.label.replace('Porsche 911 GT3 RS · ', 'GT3 RS — '),
        category: 'automotive',
        categoryLabel: 'Automotive & BTS',
        client: 'Ceramic Pro',
        year: '2026',
        lens: '35mm f/1.4 GM',
        aspect: 'landscape',
        caption: 'Additional frame from the Porsche 911 GT3 RS studio production.',
        imageSrc: s.src,
      }));

    return [...baseItems, ...extraPorsche];
  }, [category.id]);

  const uniqueClients = useMemo(
    () => Array.from(new Set(campaignFrames.map((i) => i.client))).join(' · '),
    [campaignFrames]
  );

  const uniqueOptics = useMemo(
    () => Array.from(new Set(campaignFrames.map((i) => i.lens))).join(' · '),
    [campaignFrames]
  );

  useEffect(() => {
    setLightboxIndex(null);
  }, [category.id]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i + 1) % campaignFrames.length);
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex(
          (i) => (i - 1 + campaignFrames.length) % campaignFrames.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIndex, campaignFrames.length]);

  const activeLightbox =
    lightboxIndex !== null ? campaignFrames[lightboxIndex] : null;

  return (
    <div className="min-h-viewport bg-[#070709] text-[#F4F1EA] relative overflow-x-hidden">
      {/* Subtle Category-Tinted Ambient Glow */}
      <div
        className="pointer-events-none fixed inset-0 opacity-45"
        aria-hidden="true"
        style={{
          background: `radial-gradient(60% 45% at 75% 12%, ${category.accent}1f 0%, transparent 70%)`,
        }}
      />

      <main
        className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-10 pt-24 sm:pt-32 pb-16 sm:pb-20"
        style={{
          paddingTop: 'max(6rem, calc(env(safe-area-inset-top) + 4.75rem))',
          paddingBottom: 'max(4rem, calc(env(safe-area-inset-bottom) + 3rem))',
        }}
      >
        {/* Back Navigation */}
        <div className="animate-page-in mb-7 sm:mb-10">
          <button
            type="button"
            onClick={() => onNavigate('/', '#portfolio')}
            className="group inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.22em] text-[#9AA0AE] hover:text-[#F4F1EA] transition-colors cursor-pointer"
          >
            <ArrowLeft
              size={14}
              className="text-[#C89B54] transition-transform duration-300 group-hover:-translate-x-1"
            />
            <span>Back to Showcase</span>
          </button>
        </div>

        {/* Campaign Header */}
        <header className="animate-page-in grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-10 border-b border-white/10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.28em] text-[#C89B54]">
              <span className="w-5 h-px bg-[#C89B54]/75" />
              <span>{category.subtitle}</span>
            </span>
            <h1
              className="mt-4 text-[clamp(1.85rem,7vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.98] text-[#F4F1EA] break-words"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {category.fullLabel}
            </h1>
          </div>

          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#A8ADB9] leading-relaxed">
              {category.blurb}
            </p>
          </div>
        </header>

        {/* Systematically Structured Campaign Spec Sheet */}
        <section
          aria-label="Campaign specifications"
          className="animate-page-in grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10"
          style={{ animationDelay: '70ms' }}
        >
          <div className="py-5 sm:pr-6">
            <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-[#7D828D]">
              Director & DOP
            </span>
            <span className="mt-1.5 block text-sm font-medium text-[#F4F1EA]">
              {studioConfig.clientName} · {studioConfig.productionName}
            </span>
          </div>

          <div className="py-5 sm:px-6">
            <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-[#7D828D]">
              Clients Featured
            </span>
            <span className="mt-1.5 block text-sm font-medium text-[#F4F1EA]">
              {uniqueClients}
            </span>
          </div>

          <div className="py-5 sm:px-6">
            <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-[#7D828D]">
              Optics & Glass
            </span>
            <span className="mt-1.5 block text-sm font-medium text-[#F4F1EA]">
              {uniqueOptics}
            </span>
          </div>

          <div className="py-5 sm:pl-6">
            <span className="block text-[10px] font-mono uppercase tracking-[0.24em] text-[#7D828D]">
              Delivered Media
            </span>
            <span className="mt-1.5 block text-sm font-medium text-[#F4F1EA]">
              {campaignFrames.length} Curated Still Frames
            </span>
          </div>
        </section>

        {/* Structured Photo Plates Grid */}
        <section
          aria-label="Campaign frames"
          className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10"
        >
          {campaignFrames.map((item, idx) => (
            <article
              key={item.id}
              onClick={() => setLightboxIndex(idx)}
              className={`group animate-page-in cursor-pointer bg-[#0D0E12] border border-white/10 hover:border-white/30 rounded-sm overflow-hidden transition-all duration-300 flex flex-col ${
                idx === 0 && item.aspect === 'landscape' ? 'md:col-span-2' : ''
              }`}
              style={{ animationDelay: `${Math.min(idx * 55, 330)}ms` }}
            >
              <div
                className={`relative overflow-hidden bg-[#111318] ${
                  idx === 0 && item.aspect === 'landscape'
                    ? 'aspect-[16/10] sm:aspect-auto sm:h-[460px] lg:h-[540px]'
                    : item.aspect === 'landscape'
                      ? 'aspect-[4/3] sm:aspect-auto sm:h-[340px]'
                      : 'aspect-[4/5] sm:aspect-auto sm:h-[440px]'
                }`}
              >
                <img
                  src={item.imageSrc}
                  alt={item.title}
                  loading={idx < 3 ? 'eager' : 'lazy'}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
                  <Expand size={14} />
                </div>
              </div>

              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3 flex-1 border-t border-white/8">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg sm:text-xl font-semibold text-[#F4F1EA] tracking-tight">
                    {item.title}
                  </h2>
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C89B54]">
                    {item.client}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#9AA0AE] leading-relaxed">
                  {item.caption}
                </p>

                <div className="pt-3 border-t border-white/8 flex items-center justify-between text-[11px] font-mono text-[#7D828D]">
                  <span className="inline-flex items-center gap-1.5">
                    <Aperture size={12} className="text-[#C89B54]" />
                    <span>{item.lens}</span>
                  </span>
                  <span>{item.year}</span>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* Commission CTA Band */}
        <section className="mt-16 p-7 sm:p-10 bg-[#0D0E12] border border-white/10 border-t-2 border-t-[#C89B54] rounded-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#C89B54]">
              Production Enquiry
            </span>
            <h3
              className="mt-1.5 text-2xl sm:text-3xl font-semibold text-[#F4F1EA]"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
            >
              Planning {/^[aeiou]/i.test(category.label) ? 'an' : 'a'}{' '}
              {category.label.toLowerCase()} campaign?
            </h3>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/enquire')}
            className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-sm bg-[#F4F1EA] hover:bg-white text-[#070709] text-xs font-mono font-semibold uppercase tracking-[0.22em] transition-colors cursor-pointer shrink-0"
          >
            <span>Enquire Now</span>
            <ArrowUpRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </button>
        </section>

        {/* Prev / Next Discipline Switcher */}
        <nav
          aria-label="Adjacent campaigns"
          className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 sm:flex items-center justify-between gap-4"
        >
          <button
            type="button"
            onClick={() => onNavigate(`/campaign/${prevCategory.id}`)}
            className="group flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer min-w-0"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/15 group-hover:border-white/50 flex items-center justify-center transition-colors shrink-0">
              <ChevronLeft size={15} />
            </span>
            <div className="min-w-0">
              <span className="block text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#7D828D]">
                Previous
              </span>
              <span className="block text-xs sm:text-sm font-medium text-[#F4F1EA] group-hover:text-[#C89B54] transition-colors truncate">
                {prevCategory.fullLabel}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/campaign/${nextCategory.id}`)}
            className="group flex items-center justify-end gap-2.5 sm:gap-3 text-right cursor-pointer min-w-0"
          >
            <div className="min-w-0">
              <span className="block text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#7D828D]">
                Next
              </span>
              <span className="block text-xs sm:text-sm font-medium text-[#F4F1EA] group-hover:text-[#C89B54] transition-colors truncate">
                {nextCategory.fullLabel}
              </span>
            </div>
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/15 group-hover:border-white/50 flex items-center justify-center transition-colors shrink-0">
              <ChevronRight size={15} />
            </span>
          </button>
        </nav>
      </main>

      {/* Clean Dark-Room Lightbox (touch-swipe & landscape scrollable) */}
      {activeLightbox && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-[#050507]/94 backdrop-blur-xl flex items-center justify-center p-3 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const dx = e.changedTouches[0].clientX - touchStartX;
              setTouchStartX(null);
              if (Math.abs(dx) > 48) {
                setLightboxIndex((i) =>
                  dx < 0
                    ? (i + 1) % campaignFrames.length
                    : (i - 1 + campaignFrames.length) % campaignFrames.length
                );
              }
            }}
            className="relative max-w-5xl w-full max-h-[92dvh] overflow-y-auto bg-[#0D0E12] border border-white/15 rounded-sm shadow-2xl grid grid-cols-1 md:grid-cols-12"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 w-9 h-9 rounded-full bg-black/75 border border-white/20 hover:bg-white hover:text-black text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="md:col-span-8 h-[42dvh] min-h-[220px] max-h-[540px] md:h-[540px] bg-black flex items-center justify-center">
              <img
                src={activeLightbox.imageSrc}
                alt={activeLightbox.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="md:col-span-4 p-6 sm:p-8 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/10">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#C89B54]">
                  {activeLightbox.categoryLabel}
                </span>
                <h3
                  className="text-2xl font-bold text-[#F4F1EA] mt-2"
                  style={{ fontFamily: "'Syne', sans-serif" }}
                >
                  {activeLightbox.title}
                </h3>
                <p className="text-sm text-[#9AA0AE] mt-3 leading-relaxed">
                  {activeLightbox.caption}
                </p>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span className="text-[#7D828D]">CLIENT</span>
                    <span className="text-[#F4F1EA]">{activeLightbox.client}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#7D828D]">OPTICS</span>
                    <span className="text-[#F4F1EA]">{activeLightbox.lens}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#7D828D]">YEAR</span>
                    <span className="text-[#F4F1EA]">{activeLightbox.year}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + campaignFrames.length) %
                        campaignFrames.length
                    )
                  }
                  className="flex-1 py-2.5 rounded-sm border border-white/15 hover:border-white/45 text-xs font-mono uppercase tracking-wider text-[#F4F1EA] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % campaignFrames.length)
                  }
                  className="flex-1 py-2.5 rounded-sm bg-[#F4F1EA] text-[#070709] hover:bg-white text-xs font-mono font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
