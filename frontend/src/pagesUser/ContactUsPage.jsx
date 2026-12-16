import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  Send,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import SocialMedia from '../component/componentGeneral/SocialMedia.jsx';
import GeneralInfoStore from '../store/GeneralInfoStore.js';
import ImageComponent from '../component/componentGeneral/ImageComponent.jsx';
import axios from 'axios';
import SectionHeading from '../component/componentGeneral/SectionHeading.jsx';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.5 },
};

const inputClass =
  'w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primaryColor)]/20 focus:border-[var(--primaryColor)] transition-all duration-200';

const ContactUsPage = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const { GeneralInfoList, GeneralInfoListLoading, GeneralInfoListError } =
    GeneralInfoStore();
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    emailAddress: '',
    message: '',
    website: '',
  });
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const formStartTime = Date.now();

  const sectionRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus('');

    const isHoneypotFilled = formData.website.trim().length > 0;
    const isSubmittedTooFast = Date.now() - formStartTime < 3000;

    if (isHoneypotFilled || isSubmittedTooFast) {
      setSubmitting(false);
      setStatus('error');
      return;
    }

    try {
      const res = await axios.post(`${apiUrl}/contacts`, formData);
      if (res.status >= 200 && res.status < 300) {
        setStatus('success');
        setFormData({
          fullName: '',
          phoneNumber: '',
          emailAddress: '',
          message: '',
        });
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => setStatus(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  if (GeneralInfoListError) {
    return (
      <div className="container mx-auto text-center py-20 px-4">
        <h1 className="text-xl text-gray-600">
          Something went wrong! Please try again later.
        </h1>
      </div>
    );
  }

  const BRAND = 'অনোয়ারা';
  const companyName = GeneralInfoList?.CompanyName || BRAND;
  const primaryLogo = GeneralInfoList?.PrimaryLogo;

  return (
    <>
      <style>{`
        @keyframes contactIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes contactOrbit { to { transform: rotate(360deg); } }
        .contact-in { animation: contactIn .55s cubic-bezier(.2,.8,.2,1) both; }
        .contact-orbit { animation: contactOrbit 28s linear infinite; transform-origin: center; }
        @media (prefers-reduced-motion: reduce) { .contact-in, .contact-orbit { animation: none; } }
      `}</style>

      {/* Contact Form Section */}
      <section
        ref={sectionRef}
        id="contact-form"
        aria-labelledby="contact-form-heading"
        className="brandGradientBg py-10 sm:py-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[var(--secondaryColor)]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[var(--secondaryColor)]/8 blur-3xl"
        />

        <div className="ds-container">
          <SectionHeading
            id="contact-form-heading"
            title="আমাদের কাছে লিখুন"
            sub="আপনার প্রশ্ন, অভিযোগ বা সুপারিশ — যা কিছুই হোক, আমরা শুনতে চাই।"
          />

          {GeneralInfoListLoading ? (
            <div className="grid md:grid-cols-2 gap-8">
              <Skeleton height={500} className="!rounded-2xl" />
              <Skeleton height={500} className="!rounded-2xl" />
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-5 gap-8 md:gap-12">
                {/* Left - Contact Info */}
                <motion.div
                  className="md:col-span-2 space-y-6 contact-in"
                  style={{ animationDelay: visible ? '0ms' : '0ms' }}
                  {...fadeUp}
                >
                  <div>
                    <span className="inline-block px-3 py-1 text-xs font-medium primaryBgColor text-white rounded-full mb-3">
                      যোগাযোগের তথ্য
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold italic text-[var(--primaryColor)]">
                      আমাদের সাথে যোগাযোগ করুন
                    </h2>
                    <p className="text-gray-500 mt-2 text-sm leading-relaxed">
                      ফোন, ইমেইল অথবা সরাসরি মিলে আসতে পারেন। আমাদের টিম সর্বদা
                      আপনার পাশে।
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="group ds-card p-4 hover:border-[var(--secondaryColor)]/50 hover:shadow-[var(--ds-shadow-card-hover)] transition-all duration-300">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 w-12 h-12 primaryBgColor rounded-xl flex items-center justify-center group-hover:bg-[var(--secondaryColor)] transition-colors">
                          <Phone size={20} className="text-white" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                            ফোন
                          </p>
                          <div className="flex flex-col mt-0.5">
                            {GeneralInfoList?.PhoneNumber?.map((number, i) => (
                              <a
                                key={i}
                                href={`tel:${number}`}
                                className="text-sm font-medium text-[var(--primaryColor)] hover:text-[var(--ds-green-ink)] transition-colors"
                              >
                                {number}
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="group ds-card p-4 hover:border-[var(--secondaryColor)]/50 hover:shadow-[var(--ds-shadow-card-hover)] transition-all duration-300">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 w-12 h-12 primaryBgColor rounded-xl flex items-center justify-center group-hover:bg-[var(--secondaryColor)] transition-colors">
                          <Mail size={20} className="text-white" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                            ইমেইল
                          </p>
                          <div className="flex flex-col mt-0.5">
                            {GeneralInfoList?.CompanyEmail?.map((email, i) => (
                              <a
                                key={i}
                                href={`mailto:${email}`}
                                className="text-sm font-medium text-[var(--primaryColor)] hover:text-[var(--ds-green-ink)] transition-colors"
                              >
                                {email}
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="group ds-card p-4 hover:border-[var(--secondaryColor)]/50 hover:shadow-[var(--ds-shadow-card-hover)] transition-all duration-300">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0 w-12 h-12 primaryBgColor rounded-xl flex items-center justify-center group-hover:bg-[var(--secondaryColor)] transition-colors">
                          <MapPin size={20} className="text-white" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                            ঠিকানা
                          </p>
                          <p className="text-sm font-medium text-[var(--primaryColor)] mt-0.5">
                            {GeneralInfoList?.CompanyAddress}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                      সোশ্যাল মিডিয়ায় আমাদের সাথে থাকুন
                    </p>
                    <SocialMedia />
                  </div>
                </motion.div>

                {/* Right - Form */}
                <motion.div
                  className="md:col-span-3 contact-in"
                  style={{ animationDelay: visible ? '120ms' : '0ms' }}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="ds-card ds-card-hover p-6 md:p-8">
                    <h3 className="text-xl font-bold italic text-[var(--primaryColor)] mb-1">
                      বার্তা পাঠান
                    </h3>
                    <p className="text-sm text-[var(--ds-ink-soft)] mb-6">
                      নিচের ফর্মটি পূরণ করুন, আমরা ২৪ ঘন্টার মধ্যে আপনার কাছে
                      ফিরে আসব।
                    </p>
                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-[var(--primaryColor)] mb-1.5">
                          পূর্ণ নাম{' '}
                          <span className="text-[var(--ds-sale)]">*</span>
                        </label>
                        <input
                          type="text"
                          name="fullName"
                          value={formData.fullName}
                          onChange={handleInputChange}
                          placeholder="আপনার নাম"
                          required
                          className={inputClass}
                        />
                      </div>

                      <div className="grid sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-sm font-medium text-[var(--primaryColor)] mb-1.5">
                            ফোন নম্বর{' '}
                            <span className="text-[var(--ds-sale)]">*</span>
                          </label>
                          <input
                            type="tel"
                            name="phoneNumber"
                            value={formData.phoneNumber}
                            onChange={handleInputChange}
                            placeholder="+৮৮০ ১২৩৪ ৫৬৭৮৯০"
                            required
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--primaryColor)] mb-1.5">
                            ইমেইল ঠিকানা
                          </label>
                          <input
                            type="email"
                            name="emailAddress"
                            value={formData.emailAddress}
                            onChange={handleInputChange}
                            placeholder="name@example.com"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[var(--primaryColor)] mb-1.5">
                          বার্তা{' '}
                          <span className="text-[var(--ds-sale)]">*</span>
                        </label>
                        <textarea
                          rows="5"
                          name="message"
                          value={formData.message}
                          onChange={handleInputChange}
                          required
                          placeholder="আপনার প্রশ্ন বা মতামত লিখুন..."
                          className={`${inputClass} resize-none`}
                        />
                      </div>

                      {/* Bot protection honeypot field — hidden from humans */}
                      <input
                        type="text"
                        name="website"
                        value={formData.website}
                        onChange={handleInputChange}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        style={{ display: 'none' }}
                      />

                      <button
                        type="submit"
                        disabled={submitting}
                        className="ds-btn ds-btn-primary w-full inline-flex items-center justify-center gap-2"
                      >
                        {submitting ? (
                          <>
                            <svg
                              className="animate-spin h-5 w-5"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                              />
                            </svg>
                            পাঠাচ্ছি...
                          </>
                        ) : (
                          <>
                            <Send size={18} />
                            বার্তা পাঠান
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </motion.div>
              </div>

              {/* Map */}
              {GeneralInfoList?.GoogleMapLink && (
                <motion.div
                  className="mt-12 rounded-2xl overflow-hidden shadow-[var(--ds-shadow-card)] border border-[var(--ds-chaff)] contact-in"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <iframe
                    className="w-full h-72 md:h-80"
                    src={GeneralInfoList.GoogleMapLink}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Store Location"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </motion.div>
              )}
            </>
          )}

          {/* Toast */}
          {status && (
            <div className="fixed top-6 right-6 z-50">
              <motion.div
                initial={{ opacity: 0, x: 80 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-sm font-medium border ${
                  status === 'success'
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {status === 'success' ? (
                  <CheckCircle size={18} />
                ) : (
                  <XCircle size={18} />
                )}
                {status === 'success'
                  ? 'বার্তা পাঠানো সফল হয়েছে! আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।'
                  : 'বার্তা পাঠাতে সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।'}
              </motion.div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default ContactUsPage;
