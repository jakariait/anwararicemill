import React from 'react';
import GeneralInfoStore from '../../store/GeneralInfoStore.js';
import { Link } from 'react-router-dom';

import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@/components/ui/accordion';
import { ChevronDown as ExpandMoreIcon } from 'lucide-react';
import NewsletterForm from './NewsletterForm.jsx';
import SocialMedia from './SocialMedia.jsx';
import ImageComponent from './ImageComponent.jsx';
import Skeleton from 'react-loading-skeleton';

const quickLinks = [
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/brands', label: 'Brands' },
  { to: '/contact-us', label: 'Contact' },
  { to: '/termofservice', label: 'Terms of Services' },
  { to: '/privacypolicy', label: 'Privacy Policy' },
  { to: '/refundpolicy', label: 'Refund Policy' },
  { to: '/shippinpolicy', label: 'Shipping Policy' },
  { to: '/faqs', label: 'FAQ' },
];

const accordionClass =
  'border-b border-white/10 bg-transparent px-0 shadow-none text-white';

const Footer = () => {
  const { GeneralInfoList, GeneralInfoListLoading, GeneralInfoListError } =
    GeneralInfoStore();

  if (GeneralInfoListError) {
    return (
      <footer className="bg-[var(--primaryColor)] text-white">
        <div className="ds-container py-16 text-center">
          <p className="text-sm text-white/70">
            Something went wrong! Please try again later.
          </p>
        </div>
      </footer>
    );
  }

  if (GeneralInfoListLoading) {
    return (
      <footer className="bg-[var(--primaryColor)] text-white">
        <div className="ds-container grid gap-10 py-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Skeleton height={40} width={160} />
            <div className="mt-4 space-y-2">
              <Skeleton height={12} width="90%" />
              <Skeleton height={12} width="75%" />
            </div>
          </div>
          <div className="lg:col-span-3">
            <Skeleton height={16} width={100} />
            <div className="mt-4 space-y-2">
              <Skeleton height={12} width={80} />
              <Skeleton height={12} width={70} />
              <Skeleton height={12} width={90} />
            </div>
          </div>
          <div className="lg:col-span-4">
            <Skeleton height={16} width={110} />
            <Skeleton height={40} className="mt-4" />
            <Skeleton height={40} className="mt-3" />
          </div>
        </div>
        <div className="border-t border-white/10 py-5">
          <div className="ds-container">
            <Skeleton height={14} width={280} />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-[var(--primaryColor)] text-white">
      {/*Mobile Footer*/}
      <div className="ds-container py-4 lg:hidden">
        <Accordion className={accordionClass}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon className="text-white" />}
            className="text-sm font-semibold"
          >
            About Us
          </AccordionSummary>
          <AccordionDetails className="text-sm leading-relaxed text-white/70">
            <p>{GeneralInfoList?.ShortDescription}</p>
            <h2 className="mb-3 mt-4 text-sm font-semibold">Follow Us</h2>
            <SocialMedia />
          </AccordionDetails>
        </Accordion>

        <Accordion className={accordionClass}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon className="text-white" />}
            className="text-sm font-semibold"
          >
            Quick Links
          </AccordionSummary>
          <AccordionDetails className="text-sm text-white/70">
            <ul className="space-y-2">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </AccordionDetails>
        </Accordion>

        <Accordion className={accordionClass}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon className="text-white" />}
            className="text-sm font-semibold"
          >
            Newsletter
          </AccordionSummary>
          <AccordionDetails className="text-sm text-white/70">
            <p className="mb-1">
              Take advantage of our special offer. Do not worry, we would not
              spam you.
            </p>
            <NewsletterForm />
          </AccordionDetails>
        </Accordion>

        <Link
          to="/track-order"
          className="mt-4 inline-flex text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
        >
          Track Your Order
        </Link>
      </div>

      {/*Desktop Footer*/}
      <div className="ds-container hidden py-12 lg:grid lg:grid-cols-12 lg:gap-10 lg:py-16">
        <div className="lg:col-span-5">
          <Link to="/" aria-label="Home" className="inline-block">
            {GeneralInfoList?.PrimaryLogo ? (
              <ImageComponent
                imageName={GeneralInfoList.PrimaryLogo}
                altName={GeneralInfoList?.CompanyName}
                className="h-11 w-auto max-w-[200px] object-contain"
                skeletonHeight={44}
              />
            ) : (
              <span className="text-lg font-bold tracking-tight">
                {GeneralInfoList?.CompanyName}
              </span>
            )}
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            {GeneralInfoList?.ShortDescription}
          </p>
          <h2 className="mb-3 mt-6 text-sm font-semibold">Follow Us</h2>
          <SocialMedia />
        </div>

        <nav aria-label="Quick links" className="lg:col-span-3">
          <h2 className="mb-4 text-sm font-semibold">Quick Links</h2>
          <ul className="space-y-2.5 text-sm text-white/70">
            {quickLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lg:col-span-4">
          <h2 className="mb-4 text-sm font-semibold">Newsletters</h2>
          <p className="text-sm leading-relaxed text-white/70">
            Take advantage of our special offer. Do not worry, we would not spam
            you
          </p>
          <NewsletterForm />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="ds-container flex flex-col items-center justify-center gap-2 py-5 text-center text-xs text-white/70 sm:flex-row sm:justify-between sm:text-left sm:text-sm">
          <p>
            © {new Date().getFullYear()} {GeneralInfoList?.CompanyName}. All
            Rights Reserved.
          </p>
          <p>
            Design and Developed by{' '}
            <a
              href="https://www.digiwebdigital.com/"
              className="font-medium text-[color-mix(in_srgb,var(--secondaryColor)_55%,white)] underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              DigiWeb
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
