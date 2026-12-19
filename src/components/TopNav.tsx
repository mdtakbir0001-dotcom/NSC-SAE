import type { User } from 'firebase/auth';
import { Bell, BookOpen, CalendarDays, GraduationCap, Users } from 'lucide-react';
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

const NAV_ITEMS: {
  id: CampusTab;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: 'routine', label: 'Class Routine', shortLabel: 'Routine', icon: CalendarDays },
  { id: 'notice', label: 'Notice', shortLabel: 'Notice', icon: Bell },
  { id: 'teachers', label: 'Teachers', shortLabel: 'Teachers', icon: Users },
  { id: 'results', label: 'Results', shortLabel: 'Results', icon: GraduationCap },
  { id: 'magazine', label: 'Magazine', shortLabel: 'Magazine', icon: BookOpen },
];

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
  const accountLabel =
    profile?.displayName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    (isAdmin ? 'Admin' : 'Student');

  return (
    <>
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('routine')}
            className="inline-flex items-center gap-2 md:gap-2.5 font-display text-[15px] sm:text-lg font-semibold tracking-tight text-[#0f172a] whitespace-nowrap min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8]"
          >
            <img
              src={COLLEGE_LOGO_IMAGE}
              alt="Narsingdi Science College Crest"
              className="w-7 h-7 md:w-8 md:h-8 object-contain rounded bg-white shrink-0"
            />
            <span className="sm:hidden truncate">NSC Portal</span>
            <span className="hidden sm:inline truncate">Narsingdi Science College</span>
          </button>

          <nav
            aria-label="Primary campus navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8] ${
                    isActive
                      ? 'text-[#0f2942]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#0f2942]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            {user ? (
              <button
                type="button"
                onClick={onOpenProfile}
                className="px-3 md:px-4 py-1.5 md:py-2 min-h-[38px] md:min-h-0 text-xs sm:text-sm font-medium text-[#0f2942] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[148px] sm:max-w-[180px] truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
              >
                {isAdmin ? `${accountLabel} · Admin` : accountLabel}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="px-3 md:px-4 py-1.5 md:py-2 min-h-[38px] md:min-h-0 text-xs sm:text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
              >
                {authLoading ? 'Connecting...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Fixed Thumb-Zone Bottom Navigation Bar (Mobile only) */}
      <nav
        aria-label="Mobile campus navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors active:scale-95 ${
                  isActive ? 'text-[#0f2942]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 bg-[#0f2942] rounded-b-full"
                  />
                )}
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
