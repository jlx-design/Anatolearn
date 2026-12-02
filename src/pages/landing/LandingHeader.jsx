import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { BRAND_NAME } from '@/lib/brand';
import { BONE, INK } from '@/pages/landing/media';

export default function LandingHeader({ user, startHref }) {
  return (
    <header className="mx-auto flex h-[calc(5rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] w-full max-w-[1240px] items-center justify-between px-5 sm:px-8">
      <Link to="/welcome" className="flex items-center gap-3">
        <Logo size="sm" />
        <span className="text-[15px] font-medium tracking-tight">{BRAND_NAME}</span>
      </Link>
      <nav className="hidden items-center gap-8 text-[12px] tracking-normal md:flex font-medium" style={{ color: 'rgba(20,32,29,0.6)' }}>
        <a href="#method" className="transition-colors hover:text-black">Method</a>
        <a href="#library" className="transition-colors hover:text-black">Library</a>
        <a href="#features" className="transition-colors hover:text-black">Features</a>
        <a href="#founder" className="transition-colors hover:text-black">About</a>
      </nav>
      <div className="flex items-center gap-2">
        {user ? null : (
          <Link to="/login" className="hidden rounded-full px-4 py-2 text-[13px] transition-colors hover:bg-black/5 sm:inline-flex" style={{ color: 'rgba(20,32,29,0.8)' }}>
            Sign in
          </Link>
        )}
        <Link
          to={startHref}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition-transform hover:-translate-y-px"
          style={{ background: BONE, color: INK }}
        >
          {user ? 'Open dashboard' : 'Start free'} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
