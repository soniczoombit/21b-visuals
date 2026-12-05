import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Instagram,
  Mail,
} from 'lucide-react';
import { studioConfig } from '../config/studioConfig';

const SERVICE_OPTIONS = [
  'Commercial & Brand',
  'Fashion & Editorial',
  'Automotive & Motion',
  'Products & Luxury',
  'Food & Hospitality',
  'Real Estate & Interiors',
  'Events & Campaigns',
];

export default function EnquirePage({ onNavigate }) {
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: 'Commercial & Brand',
    timeline: '',
    message: '',
  });

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(studioConfig.email).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const mailtoHref = `mailto:${studioConfig.email}?subject=${encodeURIComponent(
    `[XXIB Visuals Enquiry] ${formData.service} — ${formData.name || 'New Brief'}`
  )}&body=${encodeURIComponent(
    `Name: ${formData.name}\nEmail: ${formData.email}\nPhone: ${formData.phone || '-'}\nDiscipline: ${formData.service}\nLocation & Timeline: ${formData.timeline || '-'}\n\nBrief:\n${formData.message}`
  )}`;

  const fieldLabel =
    'block text-[11px] font-medium uppercase tracking-[0.16em] text-[#989DA8] mb-2';

  const studioInput =
    'w-full font-sans bg-white/[0.03] hover:bg-white/[0.05] focus:bg-white/[0.06] border border-white/12 focus:border-[#C89B54]/80 rounded-lg px-4 py-3 text-base sm:text-[15px] font-normal text-[#F4F1EA] placeholder:text-white/30 outline-none transition-all duration-250';

  return (
    <div className="min-h-viewport bg-[#070709] text-[#F4F1EA] flex flex-col justify-between relative overflow-x-hidden">
      {/* Subtle atmospheric ambient gradient */}
      <div
        className="pointer-events-none fixed inset-0 opacity-65"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(65% 55% at 80% 18%, rgba(200,155,84,0.08) 0%, transparent 65%), radial-gradient(50% 45% at 15% 85%, rgba(224,79,45,0.06) 0%, transparent 70%)',
        }}
      />

      <main
        className="relative z-10 max-w-[1380px] w-full mx-auto px-5 sm:px-10 pt-24 sm:pt-32 pb-12 sm:pb-16 flex-1 flex flex-col justify-center"
        style={{
          paddingTop: 'max(6rem, calc(env(safe-area-inset-top) + 4.75rem))',
        }}
      >
        {/* Minimal Back Trigger */}
        <div className="animate-page-in mb-7 sm:mb-12">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="group inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-[#9AA0AE] hover:text-[#F4F1EA] transition-colors cursor-pointer"
          >
            <ArrowLeft
              size={14}
              className="transition-transform duration-300 group-hover:-translate-x-1 text-[#C89B54]"
            />
            <span>Back to Showcase</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Editorial Typography & Direct Channels */}
          <div className="lg:col-span-5 animate-page-in">
            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-[#C89B54]">
              <span className="w-6 h-px bg-[#C89B54]/70" />
              <span>Enquire · {studioConfig.location}</span>
            </div>

            <h1 className="mt-5 sm:mt-6 text-[clamp(2.15rem,7.2vw,3.5rem)] font-semibold tracking-tight leading-[1.06] text-[#F4F1EA]">
              Have a vision{' '}
              <span
                className="block sm:inline font-normal italic text-[#F4F1EA]/95"
                style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              >
                worth framing?
              </span>
            </h1>

            <p className="mt-6 text-sm sm:text-base text-[#A3A8B4] leading-relaxed max-w-md">
              Commercial photography, cinema direction, automotive motion,
              fashion editorials, and architectural storytelling led by{' '}
              <span className="text-[#F4F1EA] font-medium">
                {studioConfig.clientName}
              </span>
              .
            </p>

            {/* 1px Hairline Divider */}
            <div className="my-9 h-px w-full bg-white/10" />

            {/* Direct Contact Block */}
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#7D828D] mb-4">
                — Direct Contact
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
                <a
                  href={`mailto:${studioConfig.email}`}
                  className="text-base sm:text-lg font-medium text-[#F4F1EA] hover:text-[#C89B54] transition-colors"
                >
                  {studioConfig.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 hover:border-[#C89B54]/70 text-[11px] font-medium uppercase tracking-wider text-[#C8CCD6] hover:text-white transition-colors cursor-pointer"
                >
                  {copied ? <Check size={12} className="text-[#C89B54]" /> : <Copy size={12} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="divide-y divide-white/10">
                {studioConfig.socials.map((soc) => (
                  <a
                    key={soc.handle}
                    href={soc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between py-4 transition-colors"
                  >
                    <div>
                      <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-[#7D828D]">
                        {soc.label}
                      </span>
                      <span className="text-sm sm:text-base font-medium text-[#F4F1EA] group-hover:text-[#C89B54] transition-colors">
                        {soc.handle}
                      </span>
                    </div>
                    <span className="w-8 h-8 rounded-full border border-white/15 group-hover:border-[#F4F1EA] group-hover:bg-[#F4F1EA] group-hover:text-[#070709] flex items-center justify-center transition-all duration-300">
                      <ArrowUpRight size={14} />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[#7D828D]">
              <span>Commercial Stills</span>
              <span>·</span>
              <span>Cinema Reels</span>
              <span>·</span>
              <span>Brand Campaigns</span>
            </div>
          </div>

          {/* Right Column: Bespoke Studio Production Brief Sheet */}
          <div
            className="lg:col-span-7 animate-page-in"
            style={{ animationDelay: '90ms' }}
          >
            <div className="bg-[#0D0E12] border border-white/10 border-t-2 border-t-[#C89B54] rounded-xl p-6 sm:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.65)]">
              {submitted ? (
                <div className="py-12 sm:py-16">
                  <span className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#C89B54]">
                    Brief Prepared
                  </span>
                  <h2
                    className="mt-3 text-3xl sm:text-4xl font-normal italic text-[#F4F1EA]"
                    style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                  >
                    Thank you, {formData.name || 'partner'}.
                  </h2>
                  <p className="mt-3 text-sm text-[#9AA0AE] max-w-md leading-relaxed">
                    Your project brief for{' '}
                    <span className="text-[#F4F1EA] font-medium">{formData.service}</span> is
                    ready. Send it straight via your mail client or reach out on
                    Instagram for immediate scheduling.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#F4F1EA] text-[#070709] hover:bg-white text-xs font-semibold uppercase tracking-[0.2em] transition-colors"
                    >
                      <span>Open in Mail App</span>
                      <ArrowUpRight size={14} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="px-5 py-3.5 rounded-full border border-white/15 hover:border-white/40 text-xs font-medium uppercase tracking-[0.18em] text-[#C8CCD6] hover:text-white transition-colors cursor-pointer"
                    >
                      Edit Brief
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-3 pb-5 border-b border-white/10">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#C89B54]">
                        Get in Touch
                      </span>
                      <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F1EA]">
                        Commission a{' '}
                        <span
                          className="font-normal italic"
                          style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
                        >
                          Production
                        </span>
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#9AA0AE]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C89B54]" />
                      24–48h Response
                    </span>
                  </div>

                  {/* Interactive Discipline Pill Selector (replaces native HTML <select>) */}
                  <div>
                    <span className={fieldLabel}>Discipline *</span>
                    <div className="flex flex-wrap gap-2">
                      {SERVICE_OPTIONS.map((option) => {
                        const active = formData.service === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, service: option })
                            }
                            className={`px-3.5 py-2 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer border ${
                              active
                                ? 'bg-[#F4F1EA] text-[#070709] border-[#F4F1EA] shadow-sm'
                                : 'bg-white/[0.03] text-[#B8BDC8] border-white/12 hover:border-white/35 hover:text-white'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="enq-name" className={fieldLabel}>
                        Full Name *
                      </label>
                      <input
                        id="enq-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="Alex Rivera"
                        className={studioInput}
                      />
                    </div>

                    <div>
                      <label htmlFor="enq-email" className={fieldLabel}>
                        Email Address *
                      </label>
                      <input
                        id="enq-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="alex@brand.com"
                        className={studioInput}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="enq-phone" className={fieldLabel}>
                        Phone / WhatsApp
                      </label>
                      <input
                        id="enq-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="+91 98XXX XXXXX"
                        className={studioInput}
                      />
                    </div>

                    <div>
                      <label htmlFor="enq-timeline" className={fieldLabel}>
                        Location & Timeline
                      </label>
                      <input
                        id="enq-timeline"
                        type="text"
                        value={formData.timeline}
                        onChange={(e) =>
                          setFormData({ ...formData, timeline: e.target.value })
                        }
                        placeholder="Mumbai · Next month"
                        className={studioInput}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="enq-brief" className={fieldLabel}>
                      Project Brief *
                    </label>
                    <textarea
                      id="enq-brief"
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="Share your shoot concept, deliverables, references, and target dates..."
                      className={`${studioInput} resize-none`}
                    />
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      className="group w-full py-3.5 px-6 rounded-full bg-[#F4F1EA] hover:bg-white text-[#070709] text-xs font-semibold uppercase tracking-[0.22em] flex items-center justify-between transition-all duration-300 cursor-pointer shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
                    >
                      <span>Send Enquiry</span>
                      <span className="w-7 h-7 rounded-full bg-[#070709] text-[#F4F1EA] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight size={14} />
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Minimal Split Footer */}
      <footer
        className="relative z-10 border-t border-white/10"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-[1380px] mx-auto px-5 sm:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#7D828D] text-center sm:text-left">
          <span className="text-[#F4F1EA]/85">
            {studioConfig.productionName} · {studioConfig.clientName}
          </span>

          <div className="flex items-center gap-3">
            <a
              href="https://www.instagram.com/21b_visuals/"
              target="_blank"
              rel="noreferrer"
              aria-label="@21b_visuals on Instagram"
              className="w-8 h-8 rounded-full border border-white/15 hover:border-[#F4F1EA] hover:text-[#F4F1EA] flex items-center justify-center transition-colors"
            >
              <Instagram size={13} />
            </a>
            <a
              href={`mailto:${studioConfig.email}`}
              aria-label="Email XXIB Visuals"
              className="w-8 h-8 rounded-full border border-white/15 hover:border-[#F4F1EA] hover:text-[#F4F1EA] flex items-center justify-center transition-colors"
            >
              <Mail size={13} />
            </a>
          </div>

          <span>© {new Date().getFullYear()} · Visual Portfolio</span>
        </div>
      </footer>
    </div>
  );
}
