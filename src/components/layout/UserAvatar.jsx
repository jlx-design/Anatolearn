import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';

// Profile photo from the student's profile, falling back to initials.
// Profile.jsx fires `anatolearn:profile` after saving so the photo updates straight away.
export default function UserAvatar({ user, className }) {
  const [src, setSrc] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener('anatolearn:profile', refresh);
    return () => window.removeEventListener('anatolearn:profile', refresh);
  }, []);

  useEffect(() => {
    if (!user?.email) return undefined;
    let alive = true;
    (async () => {
      try {
        const { items } = await base44.entities.StudentProfile.filter({ email: user.email }, { limit: 1 });
        const uri = items?.[0]?.avatar_url;
        if (!uri) return alive && setSrc('');
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 60 * 60 * 12 });
        if (alive) setSrc(signed_url || '');
      } catch {
        if (alive) setSrc('');
      }
    })();
    return () => {
      alive = false;
    };
  }, [user?.email, tick]);

  const initials = (user?.full_name || user?.email || 'JL')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className={cn('grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-secondary text-[11px] font-semibold', className)}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" onError={() => setSrc('')} /> : initials}
    </div>
  );
}
