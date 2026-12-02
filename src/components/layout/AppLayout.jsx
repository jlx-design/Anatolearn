import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity, BookOpen, Brain, ClipboardList, Flag, Globe, Home, Images, LayoutDashboard, LineChart,
  ListChecks, LogOut, Menu, Microscope, Palette, Settings, ShieldCheck, Timer, User, Users,
} from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { BRAND_NAME, BRAND_SHORT_NAME, BRAND_TAGLINE } from '@/lib/brand';
import { useAuth } from '@/lib/AuthContext';
import useIsAdmin from '@/hooks/useIsAdmin';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const STUDENT_NAV = [
  { to: '/', label: 'Home', short: 'Home', icon: Home, end: true },
  { to: '/library', label: 'Anatomy library', short: 'Library', icon: BookOpen },
  { to: '/steeplechase', label: 'Steeplechase', short: 'Spotter', icon: Timer, badge: 'New' },
  { to: '/exams', label: 'Examinations', short: 'Exams', icon: ClipboardList },
  { to: '/tutor', label: 'AI tutor', short: 'Tutor', icon: Brain },
  { to: '/progress', label: 'My progress', icon: LineChart },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/appearance', label: 'Appearance', icon: Palette },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/notes', label: 'Lecture notes', icon: BookOpen },
  { to: '/admin/images', label: 'Image library', icon: Images },
  { to: '/admin/imports', label: 'Image import', icon: Globe },
  { to: '/admin/pins', label: 'Pin editor', icon: Microscope },
  { to: '/admin/questions', label: 'Question bank', icon: ListChecks },
  { to: '/admin/stations', label: 'Station bank', icon: Flag },
  { to: '/admin/exams', label: 'Practical exams', icon: ClipboardList },
  { to: '/admin/analytics', label: 'Usage analytics', icon: Activity },
  { to: '/admin/students', label: 'Student analytics', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV = STUDENT_NAV.slice(0, 5);

function NavItem({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
          isActive
            ? 'bg-secondary text-foreground'
            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-primary transition-opacity',
              isActive ? 'opacity-100' : 'opacity-0',
            )}
          />
          <Icon className={cn('h-[15px] w-[15px]', isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} strokeWidth={1.75} />
          <span className="truncate">{item.label}</span>
          {item.badge ? (
            <span className="ml-auto rounded-full bg-primary/12 px-1.5 py-px text-[11px] tracking-normal text-primary font-medium">
              {item.badge}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <Logo size="sm" />
      <div className={cn('leading-tight', compact && 'hidden sm:block')}>
        <p className="font-heading text-[13.5px] font-semibold tracking-tight">{compact ? BRAND_SHORT_NAME : BRAND_NAME}</p>
        <p className="text-[11px] tracking-normal text-muted-foreground font-medium">Applied anatomy</p>
      </div>
    </div>
  );
}

function UserCard({ user, onSignOut }) {
  const initials = (user?.full_name || user?.email || 'JL')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="border-t border-border p-3">
      <div className="flex items-center gap-2.5">
        <div className="grid h-8 w-8 place-items-center rounded-full border border-border bg-secondary font-mono text-[10px] font-medium">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium">{user?.full_name || 'Student'}</p>
          <p className="truncate text-[11.5px] tracking-normal text-muted-foreground font-medium">{user?.role || 'learner'}</p>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={onSignOut} aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const signOut = () => {
    logout(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className="app-sidebar fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-border bg-card lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Brand />
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <p className="eyebrow px-3 pb-2">Study</p>
          <div className="space-y-0.5">
            {STUDENT_NAV.map((item) => (
              <NavItem key={item.to} item={item} />
            ))}
          </div>
          {isAdmin && (
            <>
              <div className="my-4 flex items-center gap-2 px-3">
                <ShieldCheck className="h-3 w-3 text-primary" />
                <p className="eyebrow !text-primary">Administration</p>
              </div>
              <div className="space-y-0.5">
                {ADMIN_NAV.map((item) => (
                  <NavItem key={item.to} item={item} />
                ))}
              </div>
            </>
          )}
        </nav>
        <UserCard user={user} onSignOut={signOut} />
      </aside>

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-[calc(3.5rem+var(--safe-top))] items-center pt-[var(--safe-top)] justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation"
                  className="-ml-2 grid place-items-center rounded-lg text-foreground transition-colors hover:bg-secondary active:bg-secondary"
                  style={{ width: 52, height: 52 }}
                >
                  <Menu style={{ width: 30, height: 30 }} strokeWidth={2.25} />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] p-0 pt-[var(--safe-top)] pb-[env(safe-area-inset-bottom)] overflow-y-auto">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="px-5 pb-5 pt-6">
                  <Brand />
                </div>
                <nav className="px-3">
                  <div className="space-y-0.5">
                    {STUDENT_NAV.map((item) => (
                      <NavItem key={item.to} item={item} onNavigate={() => setMenuOpen(false)} />
                    ))}
                  </div>
                  {isAdmin && (
                    <>
                      <p className="eyebrow px-3 pb-2 pt-5">Administration</p>
                      <div className="space-y-0.5">
                        {ADMIN_NAV.map((item) => (
                          <NavItem key={item.to} item={item} onNavigate={() => setMenuOpen(false)} />
                        ))}
                      </div>
                    </>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
            <Brand compact />
          </div>
          <p className="hidden text-[12px] tracking-normal text-muted-foreground lg:block font-medium">
            {BRAND_TAGLINE}
          </p>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <div className="ml-1 grid h-8 w-8 place-items-center rounded-full border border-border bg-secondary font-mono text-[10px]">
              {(user?.full_name || user?.email || 'JL').slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-6 sm:px-6 lg:pb-14 lg:pt-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                <span className="truncate px-1">{item.short || item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
