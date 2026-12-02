import { Link } from 'react-router-dom';
import Logo from '@/components/brand/Logo';
import { BRAND_NAME, COPYRIGHT, OWNER_NAME } from '@/lib/brand';

export default function LandingFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-5 pb-10 pt-6 sm:px-8 md:flex-row md:items-start md:justify-between" style={{ borderTop: '1px solid rgba(20,32,29,0.1)' }}>
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <Logo size="sm" />
          <span className="text-[14px] font-medium">{BRAND_NAME}</span>
        </div>
        <p className="font-mono text-[9.5px] uppercase tracking-[0.18em]" style={{ color: 'rgba(20,32,29,0.4)' }}>
          {COPYRIGHT} · Designed &amp; built by {OWNER_NAME}
        </p>
      </div>
      <p className="max-w-[56ch] text-[11.5px] leading-relaxed" style={{ color: 'rgba(20,32,29,0.4)' }}>
        Cadaveric photographs on this page: David L. Bassett, MD, Bassett Collection of Stereoscopic Images of Human
        Anatomy, © Stanford University (Lane Medical Library), licensed CC BY-SA 4.0. For educational use.
      </p>
      <div className="flex gap-5 text-[13px]" style={{ color: 'rgba(20,32,29,0.6)' }}>
        <Link to="/login" className="hover:text-black">Sign in</Link>
        <Link to="/register" className="hover:text-black">Create account</Link>
      </div>
    </footer>
  );
}
