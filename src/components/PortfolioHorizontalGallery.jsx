import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
  Aperture,
  SlidersHorizontal,
} from 'lucide-react';
import { studioConfig } from '../config/studioConfig';
import PhotoPlate from './PhotoPlate';

/**
 * Section 2: Warm Alabaster Gallery (#F4F1EA) providing high editorial contrast
 * against Brynn Rodrigues's photography and the dark 3D camera opening above.
 */
export default function PortfolioHorizontalGallery() {
  const trackRef = useRef(null);
  const categoryAnchorRefs = useRef({});

  const [activeCategory, setActiveCategory] = useState('all');
  const [filterMode, setFilterMode] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const dragState = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const categoryOrder = useMemo(
    () => studioConfig.categories.filter((c) => c.id !== 'all'),
    []
  );

  const visibleItems = useMemo(() => {
    if (!filterMode || activeCategory === 'all') {
      return studioConfig.portfolioItems;
    }
    return studioConfig.portfolioItems.filter(
      (item) => item.category === activeCategory
    );
  }, [activeCategory, filterMode]);

  const stripEntries = useMemo(() => {
    if (filterMode && activeCategory !== 'all') {
      return visibleItems.map((item, idx) => ({
        type: 'photo',
        item,
        globalIndex: idx,
      }));
    }

    const entries = [];
    let photoCounter = 0;
    for (const cat of categoryOrder) {
      const catPhotos = studioConfig.portfolioItems.filter(
        (p) => p.category === cat.id
      );
      if (catPhotos.length === 0) continue;
      entries.push({
        type: 'divider',
        category: cat,
        count: catPhotos.length,
      });
      for (const item of catPhotos) {
        entries.push({
          type: 'photo',
          item,
          globalIndex: photoCounter++,
        });
      }
    }
    return entries;
  }, [activeCategory, categoryOrder, filterMode, visibleItems]);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    setScrollProgress(el.scrollLeft / maxScroll);

    if (!filterMode) {
      const probeX = el.scrollLeft + el.clientWidth * 0.28;
      let currentCat = 'all';
      for (const cat of categoryOrder) {
        const anchor = categoryAnchorRefs.current[cat.id];
        if (anchor && anchor.offsetLeft <= probeX) {
          currentCat = cat.id;
        }
      }
      if (el.scrollLeft < 40) currentCat = 'all';
      setActiveCategory(currentCat);
    }
  };

  const handleCategorySelect = (catId) => {
    setActiveCategory(catId);
    const el = trackRef.current;
    if (!el) return;

    if (filterMode || catId === 'all') {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }

    const target = categoryAnchorRefs.current[catId];
    if (target) {
      el.scrollTo({
        left: Math.max(0, target.offsetLeft - 36),
        behavior: 'smooth',
      });
    }
  };

  const stepScroll = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.min(560, el.clientWidth * 0.72);
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  const onPointerDown = (e) => {
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e) => {
    const el = trackRef.current;
    if (!el || !dragState.current.isDown) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.25;
    if (Math.abs(walk) > 6) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const onPointerUp = () => {
    dragState.current.isDown = false;
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i + 1) % visibleItems.length);
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i - 1 + visibleItems.length) % visibleItems.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, visibleItems.length]);

  const activeLightboxItem =
    lightboxIndex !== null ? visibleItems[lightboxIndex] : null;

  return (
    <section
      id="portfolio"
      className="relative bg-[#F4F1EA] text-[#121318] border-t border-[#DCD6C8] py-12 sm:py-16 overflow-hidden"
    >
      {/* Editorial Section Header + Category Controls */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.26em] text-[#C8532F] font-semibold mb-1.5">
              <span>02 / Selected Archive</span>
              <span className="text-[#121318]/25">·</span>
              <span className="text-[#555863]">Drag or Scroll Sideways</span>
            </div>
            <h2
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121318]"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              Curated Portfolio
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFilterMode((m) => !m);
                if (trackRef.current) {
                  trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                filterMode
                  ? 'bg-[#E04F2D] border-[#E04F2D] text-white'
                  : 'bg-white border-[#D6D0C2] text-[#121318] hover:border-[#121318]'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>{filterMode ? 'Mode: Filtered' : 'Mode: Continuous Strip'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Scroll portfolio left"
                onClick={() => stepScroll(-1)}
                className="w-10 h-10 rounded-full border border-[#D6D0C2] bg-white text-[#121318] hover:bg-[#121318] hover:text-[#F4F1EA] flex items-center justify-center transition-colors cursor-pointer shadow-xs"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Scroll portfolio right"
                onClick={() => stepScroll(1)}
                className="w-10 h-10 rounded-full border border-[#D6D0C2] bg-white text-[#121318] hover:bg-[#121318] hover:text-[#F4F1EA] flex items-center justify-center transition-colors cursor-pointer shadow-xs"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* High-Contrast Sideways Category Pills */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
          {studioConfig.categories.map((cat) => {
            const count =
              cat.id === 'all'
                ? studioConfig.portfolioItems.length
                : studioConfig.portfolioItems.filter((p) => p.category === cat.id)
                    .length;
            const isActive = activeCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-[#121318] text-[#F4F1EA] border-[#121318] shadow-[0_8px_20px_rgba(18,19,24,0.16)]'
                    : 'bg-white text-[#1E2028] border-[#D6D0C2] hover:border-[#121318]/60 hover:text-[#121318]'
                }`}
              >
                <span
                  className={`font-mono text-[10px] ${
                    isActive ? 'text-[#E04F2D]' : 'text-[#737067]'
                  }`}
                >
                  {cat.code}
                </span>
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/18 text-[#F4F1EA]'
                      : 'bg-[#ECE7DC] text-[#121318]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Exhibition Filmstrip */}
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className="flex items-stretch gap-5 sm:gap-7 overflow-x-auto px-6 sm:px-10 pb-6 cursor-grab active:cursor-grabbing select-none no-scrollbar scroll-smooth"
      >
        {stripEntries.map((entry) => {
          if (entry.type === 'divider') {
            return (
              <div
                key={`div-${entry.category.id}`}
                ref={(el) => {
                  categoryAnchorRefs.current[entry.category.id] = el;
                }}
                className="shrink-0 w-[230px] sm:w-[270px] rounded-2xl border border-[#DDD7C8] bg-white p-6 sm:p-7 flex flex-col justify-between shadow-[0_6px_24px_rgba(18,19,24,0.05)]"
              >
                <div>
                  <span className="font-mono text-xs uppercase tracking-[0.25em] text-[#E04F2D] font-semibold">
                    Category {entry.category.code}
                  </span>
                  <h3
                    className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[#121318] leading-tight"
                    style={{ fontFamily: "'Syne', sans-serif" }}
                  >
                    {entry.category.label}
                  </h3>
                  <p className="mt-3 text-xs text-[#555863] leading-relaxed">
                    Swipe sideways or click any frame to inspect full camera & client details.
                  </p>
                </div>

                <div className="pt-6 border-t border-[#ECE7DC] flex items-center justify-between text-xs font-mono text-[#555863]">
                  <span>{entry.count} FRAMES</span>
                  <span className="text-[#121318] font-semibold">SCROLL →</span>
                </div>
              </div>
            );
          }

          const { item, globalIndex } = entry;
          const widthClass =
            item.aspect === 'landscape'
              ? 'w-[340px] sm:w-[490px]'
              : 'w-[270px] sm:w-[325px]';

          return (
            <article
              key={item.id}
              onClick={() => {
                if (!dragState.current.moved) setLightboxIndex(globalIndex);
              }}
              className={`group relative shrink-0 ${widthClass} bg-white rounded-2xl p-2.5 border border-[#DDD7C8] hover:border-[#121318]/50 shadow-[0_8px_28px_rgba(18,19,24,0.06)] hover:shadow-[0_16px_42px_rgba(18,19,24,0.14)] transition-all duration-400 cursor-pointer flex flex-col`}
            >
              {/* Crisp Framed Photograph */}
              <div className="relative flex-1 h-[285px] sm:h-[325px] rounded-xl overflow-hidden bg-[#16171d]">
                <PhotoPlate
                  item={item}
                  className="transition-transform duration-700 group-hover:scale-105"
                />

                <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
                  <span className="px-2.5 py-1 rounded-full bg-[#121318]/78 backdrop-blur-md text-[10px] font-mono uppercase tracking-wider text-[#F4F1EA]">
                    {item.client}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-white/90 text-[#121318] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                    <Expand size={13} />
                  </span>
                </div>
              </div>

              {/* Clean Gallery Mat Caption Strip (High-Contrast Ink on White) */}
              <div className="pt-3 pb-1 px-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-base sm:text-lg font-bold text-[#121318] tracking-tight truncate">
                    {item.title}
                  </h4>
                  <span className="shrink-0 text-[11px] font-mono text-[#6B6E7A]">
                    {item.year}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[#555863]">
                  <span className="inline-flex items-center gap-1 text-[#C8532F] font-semibold">
                    <Aperture size={11} />
                    {item.lens}
                  </span>
                  <span className="truncate max-w-[170px]">{item.categoryLabel}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Filmstrip Scrubber Bar */}
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 mt-2 flex items-center gap-4">
        <span className="text-[11px] font-mono uppercase tracking-widest text-[#555863] font-semibold shrink-0">
          Filmstrip
        </span>
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(scrollProgress * 1000)}
          onChange={(e) => {
            const el = trackRef.current;
            if (!el) return;
            const ratio = Number(e.target.value) / 1000;
            el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
          }}
          aria-label="Scrub portfolio sideways"
          className="w-full h-1.5 bg-[#DCD6C8] rounded-full appearance-none accent-[#E04F2D] cursor-pointer"
        />
        <span className="text-[11px] font-mono font-semibold text-[#121318] shrink-0 w-10 text-right">
          {Math.round(scrollProgress * 100)}%
        </span>
      </div>

      {/* Exhibition Lightbox Modal */}
      {activeLightboxItem && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-[#0d0f14]/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full bg-[#F4F1EA] text-[#121318] rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#121318] hover:bg-[#E04F2D] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="md:col-span-8 h-[340px] sm:h-[540px] bg-[#14161c] flex items-center justify-center">
              <PhotoPlate item={activeLightboxItem} className="object-contain" />
            </div>

            <div className="md:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-[#F4F1EA]">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#C8532F] font-semibold">
                  {activeLightboxItem.categoryLabel}
                </span>
                <h3
                  className="text-2xl sm:text-3xl font-bold text-[#121318] mt-2"
                  style={{ fontFamily: "'Syne', sans-serif" }}
                >
                  {activeLightboxItem.title}
                </h3>
                <p className="text-sm text-[#4A4D57] mt-3 leading-relaxed">
                  {activeLightboxItem.caption}
                </p>

                <div className="mt-6 space-y-2.5 border-t border-[#DCD6C8] pt-5 text-xs font-mono text-[#121318]">
                  <div className="flex justify-between">
                    <span className="text-[#6B6E7A]">CLIENT</span>
                    <span className="font-semibold">{activeLightboxItem.client}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6E7A]">OPTICS</span>
                    <span>{activeLightboxItem.lens}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B6E7A]">YEAR</span>
                    <span>{activeLightboxItem.year}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 pt-4 border-t border-[#DCD6C8]">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + visibleItems.length) %
                        visibleItems.length
                    )
                  }
                  className="flex-1 py-2.5 rounded-full bg-white border border-[#D6D0C2] hover:border-[#121318] text-xs font-semibold text-[#121318] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % visibleItems.length)
                  }
                  className="flex-1 py-2.5 rounded-full bg-[#121318] text-[#F4F1EA] hover:bg-[#E04F2D] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
