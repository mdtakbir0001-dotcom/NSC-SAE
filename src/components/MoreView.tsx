import {
  BookOpen,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Info,
  Library,
  LogIn,
  MapPin,
  Pencil,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { CampusTab, StudentProfile } from '../types/campus';
import { PWAInstallButton } from './PWAInstallButton';

interface MoreViewProps {
  teachersCount: number;
  magazineCount: number;
  libraryCount: number;
  pendingReviewCount: number;
  isSignedIn: boolean;
  isAdmin: boolean;
  profile: StudentProfile | null;
  onNavigate: (tab: CampusTab) => void;
  onSignIn: () => void;
  onOpenProfile: () => void;
  onEditPrincipal: () => void;
  onOpenAdminPanel: () => void;
}

export function MoreView({
  teachersCount,
  magazineCount,
  libraryCount,
  pendingReviewCount,
  isSignedIn,
  isAdmin,
  profile,
  onNavigate,
  onSignIn,
  onOpenProfile,
  onEditPrincipal,
  onOpenAdminPanel,
}: MoreViewProps) {
  const [openInfo, setOpenInfo] = useState<'about' | 'contact' | null>(null);

  function toggleInfo(section: 'about' | 'contact') {
    setOpenInfo((prev) => (prev === section ? null : section));
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
          More
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Faculty directory, campus magazine, college details, and account access.
        </p>
      </div>

      {/* Academics & Campus */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        <button
          type="button"
          onClick={() => onNavigate('teachers')}
          className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Teachers</span>
              <span className="block text-xs text-slate-500 tabular-nums">
                Faculty Directory · {teachersCount} profiles
              </span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('magazine')}
          className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Magazine</span>
              <span className="block text-xs text-slate-500 tabular-nums">
                {magazineCount} published stories
                {isAdmin && pendingReviewCount > 0 ? ` · ${pendingReviewCount} pending review` : ''}
              </span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
              <Library className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Library</span>
              <span className="block text-xs text-slate-500 tabular-nums">
                Digital books &amp; PDF reader · {libraryCount} books
              </span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('routine')}
          className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Class Routine</span>
              <span className="block text-xs text-slate-500">Full Sunday–Thursday schedule</span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('results')}
          className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">Semester Results</span>
              <span className="block text-xs text-slate-500">Marksheets, GPA & result sheets</span>
            </span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </section>

      {/* College Information */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        <div>
          <button
            type="button"
            onClick={() => toggleInfo('about')}
            aria-expanded={openInfo === 'about'}
            className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
                <Info className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">About College</span>
                <span className="block text-xs text-slate-500">Narsingdi Science College · Est. 2008</span>
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openInfo === 'about' ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openInfo === 'about' && (
            <div className="px-4 pb-4 pt-1 text-sm text-slate-600 leading-relaxed space-y-2 border-t border-slate-50">
              <p>
                Narsingdi Science College was established in 2008 in Narsingdi, Bangladesh, with a focus on strong science education, laboratory practice, and student leadership.
              </p>
              <p>
                This official portal brings daily class routines, college notices, faculty profiles, semester results, and student magazine stories into one mobile-friendly space.
              </p>
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => toggleInfo('contact')}
            aria-expanded={openInfo === 'contact'}
            className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">Campus & Contact</span>
                <span className="block text-xs text-slate-500">Location & academic office hours</span>
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openInfo === 'contact' ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openInfo === 'contact' && (
            <div className="px-4 pb-4 pt-1 text-sm text-slate-600 leading-relaxed space-y-2 border-t border-slate-50">
              <p className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <span>Main Academic Campus, Narsingdi, Bangladesh</span>
              </p>
              <p className="text-xs text-slate-500">
                For department consultation hours, view individual profiles in the Teachers Directory. For official announcements and administrative circulars, check the Notice Board.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Account, Admin & App Install */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        {isSignedIn ? (
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#0f1e36] text-white flex items-center justify-center shrink-0">
                {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <UserRound className="w-5 h-5" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900 truncate">
                  {profile?.displayName || (isAdmin ? 'Administrator' : 'Student Profile')}
                </span>
                <span className="block text-xs text-slate-500">
                  {isAdmin ? 'Admin Access Active · Manage Profile' : 'View or edit student details'}
                </span>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#0f1e36] text-white flex items-center justify-center shrink-0">
                <LogIn className="w-5 h-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">
                  Student / Admin Login
                </span>
                <span className="block text-xs text-slate-500">
                  Sign in with Google to submit posts or manage college data
                </span>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        )}

        {isAdmin && (
          <>
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#0f1e36] text-amber-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900">
                    Admin Panel
                  </span>
                  <span className="block text-xs text-slate-500">
                    Create, edit &amp; delete Notices, Results, Magazine &amp; Library
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
            <button
              type="button"
              onClick={onEditPrincipal}
              className="w-full px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center shrink-0">
                  <Pencil className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900">
                    Principal Photo & Profile
                  </span>
                  <span className="block text-xs text-slate-500">
                    Update name, photo, and welcome message
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </>
        )}

        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">Install Mobile App</p>
            <p className="text-xs text-slate-500">
              Add Narsingdi Science College to your home screen for quick access.
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </section>
    </div>
  );
}
