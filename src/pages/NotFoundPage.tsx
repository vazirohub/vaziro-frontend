import React from 'react';
import { Link } from 'react-router-dom';
import { SEOHead } from '../components/SEOHead';

export const NotFoundPage: React.FC = () => (
  <div className="mx-auto flex max-w-xl flex-col items-center px-5 py-20 text-center">
    <SEOHead title="Page Not Found | Vaziro" description="The page you are looking for does not exist on Vaziro." canonical="" robots="noindex, follow" />
    <p className="text-6xl font-black text-[#10241e]">404</p>
    <h1 className="mt-4 text-2xl font-bold text-[#10241e]">This page could not be found</h1>
    <p className="mt-2 text-sm text-neutral-600">
      The link may be old or the page may have moved. Find verified professionals across Delhi NCR instead.
    </p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Link to="/" className="rounded-full bg-[#108a00] px-6 py-3 text-sm font-bold text-white hover:bg-[#14a800]">
        Go to homepage
      </Link>
      <Link to="/professionals" className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-bold text-[#10241e] hover:border-emerald-600">
        Find professionals
      </Link>
    </div>
  </div>
);
