import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { REGIONS } from '@/lib/anatomy';
import LandingHeader from '@/pages/landing/LandingHeader';
import HeroSection from '@/pages/landing/HeroSection';
import LibrarySection from '@/pages/landing/LibrarySection';
import MethodSection from '@/pages/landing/MethodSection';
import FeaturesSection from '@/pages/landing/FeaturesSection';
import RegionsSection from '@/pages/landing/RegionsSection';
import FounderSection from '@/pages/landing/FounderSection';
import CtaSection from '@/pages/landing/CtaSection';
import LandingFooter from '@/pages/landing/LandingFooter';
import { BONE, INK } from '@/pages/landing/media';

export default function Landing() {
  const { user } = useAuth();
  const reduced = useReducedMotion();
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke('getPublicStats')
      .then(({ data }) => {
        if (alive && data) setCounts(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const startHref = user ? '/' : '/register';
  const regions = REGIONS.filter((region) => region.id !== 'histology');

  return (
    <div className="relative min-h-screen overflow-x-hidden [overflow-x:clip]" style={{ background: INK, color: BONE }}>
      {/* grain + light */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-[0.035] [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')]" />
      <div className="pointer-events-none absolute left-1/2 top-[-20rem] z-0 h-[48rem] w-[70rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(15,118,110,0.10),transparent)]" />

      <div className="relative z-10">
        <LandingHeader user={user} startHref={startHref} />

        <HeroSection user={user} reduced={reduced} counts={counts} startHref={startHref} regions={regions} />

        <LibrarySection reduced={reduced} counts={counts} />

        <MethodSection reduced={reduced} />

        <FeaturesSection reduced={reduced} />

        <RegionsSection user={user} reduced={reduced} regions={regions} />

        <FounderSection reduced={reduced} />

        <CtaSection user={user} reduced={reduced} startHref={startHref} />

        <LandingFooter />
      </div>
    </div>
  );
}
