import { Bell, Pencil, UserRound } from 'lucide-react';
import { useState } from 'react';
import { COLLEGE_LOGO_IMAGE, HERO_CAMPUS_IMAGE } from '../data/starterCampusData';
import type {
  CampusAttachment,
  CampusNotice,
  CampusTab,
  DraftAttachment,
  OfficialRoutineDoc,
  PrincipalProfile,
  RoutineSlot,
  StudentProfile,
} from '../types/campus';
import { ClassRoutineView } from './ClassRoutineView';

interface HomeViewProps {
  routine: RoutineSlot[];
  notices: CampusNotice[];
  hasLiveRoutine: boolean;
  principal: PrincipalProfile;
  isSignedIn: boolean;
  isAdmin: boolean;
  profile: StudentProfile | null;
  importingStarter: boolean;
  officialRoutine?: OfficialRoutineDoc | null;
  onAddSlot: (slot: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>) => Promise<void>;
  onUpdateSlot: (
    slotId: string,
    slot: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>,
  ) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
  onImportStarter: () => Promise<void>;
  onFetchAttachment?: (attachmentId: string) => Promise<CampusAttachment | null>;
  onSaveOfficialRoutine?: (title: string, attachment: DraftAttachment) => Promise<void>;
  onDeleteOfficialRoutine?: () => Promise<void>;
  onOpenAttachment?: (attachmentId: string, title: string) => void;
  onEditPrincipal: () => void;
  onSignIn: () => void;
  onNavigate: (tab: CampusTab) => void;
}

export function HomeView({
  routine,
  notices,
  hasLiveRoutine,
  principal,
  isSignedIn,
  isAdmin,
  profile,
  importingStarter,
  officialRoutine = null,
  onAddSlot,
  onUpdateSlot,
  onDeleteSlot,
  onImportStarter,
  onFetchAttachment,
  onSaveOfficialRoutine,
  onDeleteOfficialRoutine,
  onOpenAttachment,
  onEditPrincipal,
  onSignIn,
  onNavigate,
}: HomeViewProps) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState('');

  const today = new Date();
  const todayLabel = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const latestNotices = [...notices]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 5);
  const tickerItems =
    latestNotices.length > 0
      ? latestNotices
      : [{ id: 'fallback', title: 'No notices published yet — check back soon for official updates.' }];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Original Narsingdi Science College Masthead Banner */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 bg-[#0f1e36] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-6 min-w-0">
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={COLLEGE_LOGO_IMAGE}
                  alt="Narsingdi Science College Official Crest"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs sm:text-sm text-slate-200 font-medium leading-snug">
                  <span className="sm:hidden">Est. 2008 · Narsingdi</span>
                  <span className="hidden sm:inline">Established 2008 · Narsingdi, Bangladesh</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-300/90 leading-snug">
                  <span>{todayLabel}</span>
                  <span aria-hidden="true" className="mx-1.5 text-slate-500">·</span>
                  <span>{profile?.semester || 'Session 2026'}</span>
                </p>
                {isAdmin && (
                  <p className="text-[11px] sm:text-xs font-medium text-amber-300 leading-snug">
                    Admin Access Active
                  </p>
                )}
              </div>
            </div>

            <div>
              <h1 className="font-display text-[21px] sm:text-4xl font-semibold text-white leading-[1.2] tracking-tight text-balance">
                Narsingdi Science College
              </h1>

              <button
                type="button"
                onClick={() => onNavigate('notice')}
                aria-label="Open Notice Board to read latest notices"
                className="mt-3.5 sm:mt-4 w-full flex items-center rounded-xl bg-white/[0.08] hover:bg-white/[0.12] border border-white/15 overflow-hidden transition-colors text-left"
              >
                <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 bg-amber-300/15 border-r border-white/15 text-[11px] sm:text-xs font-semibold text-amber-300 whitespace-nowrap">
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>Notice</span>
                </span>
                <span className="relative flex-1 min-w-0 overflow-hidden py-2.5">
                  <span className="animate-nsc-marquee items-center text-xs sm:text-sm font-medium text-slate-100 whitespace-nowrap">
                    {tickerItems.map((n, i) => (
                      <span key={`a-${n.id}-${i}`} className="inline-flex items-center pr-6">
                        <span>{n.title}</span>
                        <span aria-hidden="true" className="ml-6 text-amber-300/75">·</span>
                      </span>
                    ))}
                    {tickerItems.map((n, i) => (
                      <span
                        key={`b-${n.id}-${i}`}
                        aria-hidden="true"
                        className="inline-flex items-center pr-6"
                      >
                        <span>{n.title}</span>
                        <span className="ml-6 text-amber-300/75">·</span>
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            </div>
          </div>

          {/* Original Principal Feature Card */}
          <div className="flex-1 min-h-0 sm:min-h-[300px] lg:min-h-[340px] rounded-xl overflow-hidden bg-white/[0.06] border border-white/12 flex flex-col sm:flex-row items-stretch">
            <div className="relative w-full sm:w-56 md:w-64 lg:w-64 h-60 sm:h-auto bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
              {principal.photoUrl && failedPhotoUrl !== principal.photoUrl ? (
                <img
                  src={principal.photoUrl}
                  alt={principal.name}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoUrl(principal.photoUrl)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300 px-4 text-center">
                  <UserRound className="w-12 h-12 opacity-80" />
                  <span className="mt-2 text-xs font-medium text-slate-300/90 leading-tight">
                    Principal Photo
                  </span>
                </div>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={onEditPrincipal}
                  className="sm:hidden absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-white bg-[#0f1e36]/80 backdrop-blur-sm hover:bg-[#0f1e36] border border-white/25 rounded-lg transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{principal.isStarter ? 'Add Info' : 'Edit'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col justify-between gap-3 sm:gap-4">
              {isAdmin && (
                <div className="hidden sm:flex items-start justify-end">
                  <button
                    type="button"
                    onClick={onEditPrincipal}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-white bg-white/12 hover:bg-white/22 border border-white/20 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{principal.isStarter ? 'Add Photo & Info' : 'Edit'}</span>
                  </button>
                </div>
              )}

              <div className="my-auto">
                <h2 className="font-display text-lg sm:text-3xl font-semibold text-white leading-tight text-balance">
                  {principal.name}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-amber-200/95 font-medium">
                  <span>{principal.designation}</span>
                  {principal.qualification && (
                    <>
                      <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
                      <span className="text-slate-300 font-normal">{principal.qualification}</span>
                    </>
                  )}
                </p>
                <p className="mt-2 sm:mt-3 text-sm text-slate-200/90 leading-relaxed">
                  {principal.message}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-2.5">
            {!isSignedIn ? (
              <button
                type="button"
                onClick={onSignIn}
                className="col-span-2 sm:col-span-1 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0f1e36] bg-white hover:bg-slate-100 rounded-lg transition-colors text-center sm:whitespace-nowrap sm:shrink-0"
              >
                Sign In with Google
              </button>
            ) : isAdmin && !hasLiveRoutine ? (
              <button
                type="button"
                onClick={() => void onImportStarter()}
                disabled={importingStarter}
                className="col-span-2 sm:col-span-1 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0f1e36] bg-white hover:bg-slate-100 disabled:opacity-70 rounded-lg transition-colors text-center sm:whitespace-nowrap sm:shrink-0"
              >
                {importingStarter ? 'Loading Routine...' : 'Publish Sample Routine'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onNavigate('notice')}
              className="px-2.5 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 border border-white/20 rounded-lg transition-colors text-center leading-tight sm:whitespace-nowrap sm:shrink-0"
            >
              Notice Board
            </button>
            <button
              type="button"
              onClick={() => onNavigate('teachers')}
              className="px-2.5 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 border border-white/20 rounded-lg transition-colors text-center leading-tight sm:whitespace-nowrap sm:shrink-0"
            >
              <span className="sm:hidden">Faculty</span>
              <span className="hidden sm:inline">Faculty Directory</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="px-2.5 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 border border-white/20 rounded-lg transition-colors text-center leading-tight sm:whitespace-nowrap sm:shrink-0"
            >
              <span className="sm:hidden">Results</span>
              <span className="hidden sm:inline">Semester Results</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('magazine')}
              className="px-2.5 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium text-white bg-white/12 hover:bg-white/22 border border-white/20 rounded-lg transition-colors text-center leading-tight sm:whitespace-nowrap sm:shrink-0"
            >
              Magazine
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative h-52 sm:h-72 lg:h-auto lg:min-h-full bg-[#091324]">
          <img
            src={HERO_CAMPUS_IMAGE}
            alt="Narsingdi Science College main academic building and campus gate"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#091324]/80 via-transparent to-transparent"
          />
          <p className="absolute bottom-4 left-5 right-5 text-xs font-medium text-slate-100">
            Main Academic Campus · Narsingdi Science College
          </p>
        </div>
      </section>

      {/* Original Weekly Class Routine section below the masthead */}
      <ClassRoutineView
        routine={routine}
        hasLiveRoutine={hasLiveRoutine}
        isAdmin={isAdmin}
        importingStarter={importingStarter}
        officialRoutine={officialRoutine}
        onAddSlot={onAddSlot}
        onUpdateSlot={onUpdateSlot}
        onDeleteSlot={onDeleteSlot}
        onImportStarter={onImportStarter}
        onFetchAttachment={onFetchAttachment}
        onSaveOfficialRoutine={onSaveOfficialRoutine}
        onDeleteOfficialRoutine={onDeleteOfficialRoutine}
        onOpenAttachment={onOpenAttachment}
      />
    </div>
  );
}
