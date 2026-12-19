import { Bell, Pencil, Plus, Trash2, UserRound, X } from 'lucide-react';
import { useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { COLLEGE_LOGO_IMAGE, HERO_CAMPUS_IMAGE } from '../data/starterCampusData';
import type {
  CampusNotice,
  CampusTab,
  DayOfWeek,
  PrincipalProfile,
  RoutineSlot,
  StudentProfile,
} from '../types/campus';

interface ClassRoutineViewProps {
  routine: RoutineSlot[];
  notices: CampusNotice[];
  hasLiveRoutine: boolean;
  principal: PrincipalProfile;
  isSignedIn: boolean;
  isAdmin: boolean;
  profile: StudentProfile | null;
  importingStarter: boolean;
  onAddSlot: (slot: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>) => Promise<void>;
  onUpdateSlot: (
    slotId: string,
    slot: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>,
  ) => Promise<void>;
  onDeleteSlot: (slotId: string) => Promise<void>;
  onImportStarter: () => Promise<void>;
  onEditPrincipal: () => void;
  onSignIn: () => void;
  onNavigate: (tab: CampusTab) => void;
}

const COLLEGE_DAYS: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Sat'];

const JS_DAY_TO_COLLEGE: Record<number, DayOfWeek> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Sun',
  6: 'Sat',
};

export function ClassRoutineView({
  routine,
  notices,
  hasLiveRoutine,
  principal,
  isSignedIn,
  isAdmin,
  profile,
  importingStarter,
  onAddSlot,
  onUpdateSlot,
  onDeleteSlot,
  onImportStarter,
  onEditPrincipal,
  onSignIn,
  onNavigate,
}: ClassRoutineViewProps) {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'All'>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [failedPhotoUrl, setFailedPhotoUrl] = useState('');
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const dayCycle: (DayOfWeek | 'All')[] = ['All', ...COLLEGE_DAYS];

  function handleRoutineTouchStart(e: TouchEvent<HTMLDivElement>) {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleRoutineTouchEnd(e: TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const idx = dayCycle.indexOf(selectedDay);
    if (dx < 0) {
      setSelectedDay(dayCycle[(idx + 1) % dayCycle.length]);
    } else {
      setSelectedDay(dayCycle[(idx - 1 + dayCycle.length) % dayCycle.length]);
    }
  }

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [room, setRoom] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Sun');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:15');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const today = new Date();
  const todayLabel = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const activeDay = JS_DAY_TO_COLLEGE[today.getDay()] ?? 'Sun';
  const visibleDays = selectedDay === 'All' ? COLLEGE_DAYS : [selectedDay];
  const latestNotices = [...notices]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 5);
  const tickerItems = latestNotices.length > 0
    ? latestNotices
    : [{ id: 'fallback', title: 'No notices published yet — check back soon for official updates.' }];

  function startEditingSlot(slot: RoutineSlot) {
    setEditingSlotId(slot.id);
    setCode(slot.code);
    setTitle(slot.title);
    setInstructor(slot.instructor);
    setRoom(slot.room);
    setDayOfWeek(slot.dayOfWeek);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setFormError('');
    setShowAddForm(true);
  }

  function resetForm() {
    setEditingSlotId(null);
    setCode('');
    setTitle('');
    setInstructor('');
    setRoom('');
    setDayOfWeek('Sun');
    setStartTime('09:00');
    setEndTime('10:15');
    setFormError('');
    setShowAddForm(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (
      code.trim().length < 2 ||
      title.trim().length < 2 ||
      instructor.trim().length < 2 ||
      !room.trim()
    ) {
      setFormError('Please fill in subject code, subject name, lecturer, and room.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase().slice(0, 20),
      title: title.trim().slice(0, 120),
      instructor: instructor.trim().slice(0, 80),
      room: room.trim().slice(0, 40),
      dayOfWeek,
      startTime,
      endTime,
    };

    setSubmitting(true);
    try {
      if (editingSlotId) {
        await onUpdateSlot(editingSlotId, payload);
      } else {
        await onAddSlot(payload);
      }
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save class slot.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Narsingdi Science College Masthead Banner */}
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

          {/* Principal Feature Card */}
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

      {/* Class Routine Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Weekly Class Routine
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Sunday through Thursday lecture & lab schedule with room numbers and instructors.
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {!hasLiveRoutine && (
              <button
                type="button"
                onClick={() => void onImportStarter()}
                disabled={importingStarter}
                className="flex-1 sm:flex-none px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0f2942] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {importingStarter ? 'Loading...' : 'Load Sample Routine'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (showAddForm) {
                  resetForm();
                } else {
                  setEditingSlotId(null);
                  setShowAddForm(true);
                }
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showAddForm ? 'Close Form' : 'Add Class Slot'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Class Slot Form (Admin Only) */}
      {showAddForm && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {editingSlotId ? 'Edit Class Slot' : 'Add Class to Official Routine'}
          </h3>
          {formError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Subject Code</label>
              <input
                type="text"
                required
                maxLength={20}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="PHY 101"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Subject Title</label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mechanics, Waves & Optics"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Day</label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              >
                {COLLEGE_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Lecturer / Teacher</label>
              <input
                type="text"
                required
                maxLength={80}
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="Prof. Mahbubur Rahman"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Room / Lab</label>
              <input
                type="text"
                required
                maxLength={40}
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Science Building 204"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End Time</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
            >
              {submitting ? 'Saving...' : editingSlotId ? 'Save Changes' : 'Save Class Slot'}
            </button>
          </div>
        </form>
      )}

      {/* Day Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedDay('All')}
          className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            selectedDay === 'All'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Week
        </button>
        {COLLEGE_DAYS.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => setSelectedDay(day)}
            className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedDay === day
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {day}
          </button>
        ))}
      </div>

      <p className="md:hidden -mt-3 text-[11px] text-slate-500">
        Swipe left or right on the schedule below to switch days.
      </p>

      {/* Routine Grid */}
      {routine.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="font-display text-xl font-semibold text-slate-900">
            No classes published yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            {isAdmin
              ? 'Add official subjects manually or load the sample Narsingdi Science College routine.'
              : 'Official class routine updates are published by the college admin.'}
          </p>
          {isAdmin && (
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowAddForm(true);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg"
              >
                Add First Class
              </button>
              <button
                type="button"
                onClick={() => void onImportStarter()}
                disabled={importingStarter}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Load Sample Routine
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          onTouchStart={handleRoutineTouchStart}
          onTouchEnd={handleRoutineTouchEnd}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 touch-pan-y"
        >
          {visibleDays.map((day) => {
            const daySlots = routine
              .filter((r) => r.dayOfWeek === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            return (
              <section
                key={day}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {day}
                    {day === activeDay && (
                      <span className="ml-2 text-xs font-sans font-medium text-[#1d4ed8]">
                        Today
                      </span>
                    )}
                  </h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {daySlots.length} {daySlots.length === 1 ? 'class' : 'classes'}
                  </span>
                </div>

                {daySlots.length === 0 ? (
                  <p className="py-8 text-xs text-slate-400 text-center">No classes scheduled</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {daySlots.map((slot) => (
                      <li key={slot.id} className="py-4 first:pt-4 last:pb-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                              <span className="font-mono font-semibold text-[#0f2942]">
                                {slot.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {slot.startTime}–{slot.endTime}
                              </span>
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                              {slot.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {slot.room} · {slot.instructor}
                            </p>
                          </div>
                          {isAdmin && !slot.isStarter && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditingSlot(slot)}
                                aria-label={`Edit ${slot.code}`}
                                className="p-2.5 sm:p-1.5 text-slate-400 hover:text-[#0f2942] rounded-md transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void onDeleteSlot(slot.id)}
                                aria-label={`Remove ${slot.code}`}
                                className="p-2.5 sm:p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
