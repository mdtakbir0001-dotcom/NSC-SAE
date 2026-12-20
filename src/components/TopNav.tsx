import type { User } from 'firebase/auth';
import {
  Bell,
  CalendarDays,
  GraduationCap,
  Home,
  LayoutGrid,
  UserRound,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { COLLEGE_LOGO_IMAGE } from '../data/starterCampusData';
import type { CampusTab, StudentProfile } from '../types/campus';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  activeTab: CampusTab;
  onSelectTab: (tab: CampusTab) => void;
  user: User | null;
  profile: StudentProfile | null;
  authLoading: boolean;
  isAdmin: boolean;
  onSignIn: () => void;
  onOpenProfile: () => void;
}

const DESKTOP_NAV_ITEMS: { id: CampusTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'routine', label: 'Routine' },
  { id: 'notice', label: 'Notice' },
  { id: 'teachers', label: 'Teachers' },
  { id: 'results', label: 'Results' },
  { id: 'library', label: 'Library' },
  { id: 'magazine', label: 'Magazine' },
];

const MOBILE_BOTTOM_ITEMS: {
  id: CampusTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'routine', label: 'Routine', icon: CalendarDays },
  { id: 'notice', label: 'Notice', icon: Bell },
  { id: 'results', label: 'Results', icon: GraduationCap },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TopNav({
  activeTab,
  onSelectTab,
  user,
  profile,
  authLoading,
  isAdmin,
  onSignIn,
  onOpenProfile,
}: TopNavProps) {
  const displayName = profile?.displayName || user?.displayName || (isAdmin ? 'Admin' : 'Student');
  const accountLabel = displayName.split(' ')[0];
  const isMoreGroupActive =
    activeTab === 'more' ||
    activeTab === 'teachers' ||
    activeTab === 'magazine' ||
    activeTab === 'library';

  function handleSelect(tab: CampusTab) {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      {/* Compact Mobile Header + Full Desktop Top Bar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-[52px] md:h-16 flex items-center justify-between gap-2.5 md:gap-8">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="inline-flex items-center gap-2 md:gap-2.5 font-display text-[14px] sm:text-base md:text-lg font-semibold tracking-tight text-[#0f1e36] whitespace-nowrap min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8]"
          >
            <img
              src={COLLEGE_LOGO_IMAGE}
              alt="Narsingdi Science College Crest"
              className="w-7 h-7 md:w-8 md:h-8 object-contain rounded bg-white shrink-0"
            />
            <span className="truncate">Narsingdi Science College</span>
          </button>

          <nav
            aria-label="Primary campus navigation"
            className="hidden md:flex items-center gap-6"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8] ${
                    isActive ? 'text-[#0f1e36]' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#0f1e36]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            {user ? (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={`Open profile for ${displayName}`}
                className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2 md:px-4 md:py-2 text-xs sm:text-sm font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-full md:rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[180px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
              >
                <span className="md:hidden font-semibold text-[11px]">
                  {getInitials(displayName)}
                </span>
                <span className="hidden md:inline truncate">
                  {isAdmin ? `${accountLabel} · Admin` : accountLabel}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                aria-label="Sign in with Google"
                className="inline-flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] px-2.5 md:px-4 md:py-2 text-xs sm:text-sm font-medium text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-60 rounded-full md:rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
              >
                <UserRound className="w-4 h-4 md:hidden shrink-0" />
                <span className="hidden md:inline">
                  {authLoading ? 'Connecting...' : 'Sign In'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Fixed Thumb-Zone Bottom Navigation Bar (Mobile only) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 rounded-t-2xl shadow-[0_-4px_20px_rgba(15,30,54,0.06)] pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] px-1">
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.id === 'more' ? isMoreGroupActive : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1d4ed8] ${
                  isActive
                    ? 'text-[#0f1e36]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-4 h-[2.5px] bg-[#0f1e36] rounded-b-full"
                  />
                )}
                <Icon
                  className={`w-[21px] h-[21px] ${
                    isActive ? 'stroke-[2.3]' : 'stroke-[1.75]'
                  }`}
                />
                <span
                  className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
                    isActive ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
