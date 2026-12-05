import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Instagram,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { studioConfig } from '../config/studioConfig';

export default function ContactSection() {
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    category: 'Commercial / Brand Shoot',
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

  return (
    <section
      id="contact"
      className="relative bg-[#12141B] text-[#F4F1EA] border-t border-white/10 pt-24 pb-14 px-6 sm:px-10"
    >
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Contacts & Socials */}
          <div className="lg:col-span-6">
            <span className="text-xs font-mono uppercase tracking-[0.26em] text-[#C89B54] font-semibold">
              03 / Bookings & Contacts
            </span>

            <h2
              className="mt-4 text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#F6F4EE] leading-[1.02]"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              Let’s frame your next campaign.
            </h2>

            <p className="mt-5 text-base sm:text-lg text-[#B5BAC5] max-w-lg leading-relaxed">
              Commercial photography, fashion editorials, automotive films,
              hospitality & architectural production by{' '}
              <span className="text-[#F6F4EE] font-semibold">
                {studioConfig.clientName}
              </span>{' '}
              ({studioConfig.productionName}).
            </p>

            {/* Direct Email Card */}
            <div className="mt-9 p-5 rounded-2xl bg-[#1A1D26] border border-white/12 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#E04F2D]/18 border border-[#E04F2D]/45 flex items-center justify-center text-[#E04F2D]">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#9AA0AE]">
                    Direct Email
                  </p>
                  <a
                    href={`mailto:${studioConfig.email}`}
                    className="text-base sm:text-lg font-semibold text-[#F6F4EE] hover:text-[#E04F2D] transition-colors"
                  >
                    {studioConfig.email}
                  </a>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F1EA] text-[#121318] hover:bg-[#E04F2D] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied' : 'Copy Email'}</span>
              </button>
            </div>

            {/* Instagram Cards (@21b_visuals & @brrod21) */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {studioConfig.socials.map((soc) => (
                <a
                  key={soc.handle}
                  href={soc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group p-5 rounded-2xl bg-[#1A1D26] border border-white/12 hover:border-[#C89B54]/70 hover:bg-[#202430] transition-all flex flex-col justify-between gap-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#C89B54]">
                      <Instagram size={14} className="text-[#E04F2D]" />
                      {soc.label}
                    </span>
                    <ArrowUpRight
                      size={16}
                      className="text-white/45 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                    />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#F6F4EE] tracking-tight">
                      {soc.handle}
                    </p>
                    <p className="text-xs text-[#9AA0AE] mt-1 leading-relaxed">
                      {soc.description}
                    </p>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-6 flex items-center gap-2 text-xs text-[#9AA0AE] font-mono">
              <MapPin size={14} className="text-[#E04F2D]" />
              <span>{studioConfig.location}</span>
            </div>
          </div>

          {/* Right Column: High-Contrast Ivory Booking Form Card */}
          <div className="lg:col-span-6">
            <div className="p-6 sm:p-9 rounded-3xl bg-[#F4F1EA] text-[#121318] shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
              {submitted ? (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#E04F2D]/15 border border-[#E04F2D] text-[#E04F2D] flex items-center justify-center mx-auto mb-4">
                    <Check size={22} />
                  </div>
                  <h3 className="text-2xl font-bold text-[#121318]">
                    Inquiry Ready for {studioConfig.clientName}
                  </h3>
                  <p className="text-sm text-[#4A4D57] mt-2 max-w-md mx-auto">
                    Thanks {formData.name || 'for reaching out'}. You can also DM{' '}
                    <a
                      href="https://www.instagram.com/21b_visuals/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#C8532F] font-semibold underline"
                    >
                      @21b_visuals
                    </a>{' '}
                    directly on Instagram for immediate scheduling.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-6 px-5 py-2.5 rounded-full bg-[#121318] text-[#F4F1EA] text-xs font-semibold cursor-pointer"
                  >
                    Send Another Brief
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="flex items-center justify-between border-b border-[#DCD6C8] pb-4">
                    <h3
                      className="text-xl font-bold text-[#121318]"
                      style={{ fontFamily: "'Syne', sans-serif" }}
                    >
                      Book a Shoot
                    </h3>
                    <span className="text-xs font-mono font-semibold text-[#C8532F]">
                      24–48H RESPONSE
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#555863] font-semibold">
                        Your Name
                      </span>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="Alex Rivera"
                        className="mt-2 w-full px-4 py-3 rounded-xl bg-white border border-[#D6D0C2] focus:border-[#E04F2D] outline-none text-sm text-[#121318] placeholder:text-[#9A9CA6]"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-mono uppercase tracking-wider text-[#555863] font-semibold">
                        Email Address
                      </span>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        placeholder="alex@brand.com"
                        className="mt-2 w-full px-4 py-3 rounded-xl bg-white border border-[#D6D0C2] focus:border-[#E04F2D] outline-none text-sm text-[#121318] placeholder:text-[#9A9CA6]"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#555863] font-semibold">
                      Shoot Category
                    </span>
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className="mt-2 w-full px-4 py-3 rounded-xl bg-white border border-[#D6D0C2] focus:border-[#E04F2D] outline-none text-sm text-[#121318]"
                    >
                      <option>Commercial / Brand Shoot</option>
                      <option>Fashion & Editorial</option>
                      <option>Automotive & BTS</option>
                      <option>Products & Luxury</option>
                      <option>Food & Hospitality</option>
                      <option>Real Estate & Interiors</option>
                      <option>Events & Campaigns</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-mono uppercase tracking-wider text-[#555863] font-semibold">
                      Project Brief / Dates
                    </span>
                    <textarea
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="Tell Brynn about the shoot concept, location, and timeline..."
                      className="mt-2 w-full px-4 py-3 rounded-xl bg-white border border-[#D6D0C2] focus:border-[#E04F2D] outline-none text-sm text-[#121318] placeholder:text-[#9A9CA6] resize-none"
                    />
                  </label>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-full bg-[#121318] hover:bg-[#E04F2D] text-[#F4F1EA] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Send size={15} />
                    <span>Send Inquiry to {studioConfig.productionName}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Footer Bar */}
        <footer className="mt-20 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AA0AE] font-mono">
          <span>
            © {new Date().getFullYear()} {studioConfig.productionName} ·{' '}
            {studioConfig.clientName}
          </span>
          <div className="flex items-center gap-6">
            <a
              href="https://www.instagram.com/21b_visuals/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              IG / @21b_visuals
            </a>
            <a
              href="https://www.instagram.com/brrod21/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              IG / @brrod21
            </a>
            <a
              href={`mailto:${studioConfig.email}`}
              className="hover:text-white transition-colors"
            >
              {studioConfig.email}
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}
