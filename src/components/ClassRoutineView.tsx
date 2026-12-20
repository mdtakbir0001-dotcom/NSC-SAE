import {
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { dataUrlToBlobUrl, formatBytes } from '../lib/attachments';
import type {
  CampusAttachment,
  DayOfWeek,
  DraftAttachment,
  OfficialRoutineDoc,
  RoutineSlot,
} from '../types/campus';
import { AttachmentField } from './AttachmentField';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface ClassRoutineViewProps {
  routine: RoutineSlot[];
  hasLiveRoutine: boolean;
  isAdmin: boolean;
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
}

const COLLEGE_DAYS: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Sat'];

const DAY_FULL_NAMES: Record<DayOfWeek, string> = {
  Sun: 'Sunday',
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Sat: 'Saturday',
};

const JS_DAY_TO_COLLEGE: Record<number, DayOfWeek> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Sun',
  6: 'Sat',
};

type RoutineSectionTab = 'class' | 'official';

export function ClassRoutineView({
  routine,
  hasLiveRoutine,
  isAdmin,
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
}: ClassRoutineViewProps) {
  const [sectionTab, setSectionTab] = useState<RoutineSectionTab>('class');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'All'>('All');

  // Admin Class Routine form state
  const [showSlotForm, setShowSlotForm] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [editingRoom, setEditingRoom] = useState('');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Sun');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteSlot, setPendingDeleteSlot] = useState<RoutineSlot | null>(null);

  // Official Routine upload/preview state
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [officialTitle, setOfficialTitle] = useState('');
  const [draftFile, setDraftFile] = useState<DraftAttachment | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pendingDeleteOfficial, setPendingDeleteOfficial] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Lazy-loaded official routine preview state
  const [loadedAttachment, setLoadedAttachment] = useState<CampusAttachment | null>(null);
  const [loadingOfficial, setLoadingOfficial] = useState(false);
  const [officialLoadError, setOfficialLoadError] = useState('');
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');

  const activeDay = JS_DAY_TO_COLLEGE[new Date().getDay()] ?? 'Sun';

  const visibleTableSlots = routine
    .filter((r) => selectedDay === 'All' || r.dayOfWeek === selectedDay)
    .sort((a, b) => {
      const dayDiff = COLLEGE_DAYS.indexOf(a.dayOfWeek) - COLLEGE_DAYS.indexOf(b.dayOfWeek);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

  const liveSlots = routine.filter((r) => !r.isStarter);

  // Load the official routine file bytes only when the Official Routine tab is open
  useEffect(() => {
    if (sectionTab !== 'official' || !officialRoutine?.attachmentId || !onFetchAttachment) {
      return;
    }
    if (loadedAttachment?.id === officialRoutine.attachmentId) {
      return;
    }

    let cancelled = false;
    setLoadingOfficial(true);
    setOfficialLoadError('');

    onFetchAttachment(officialRoutine.attachmentId)
      .then((att) => {
        if (cancelled) return;
        if (!att) {
          setLoadedAttachment(null);
          setOfficialLoadError('The uploaded routine file could not be found.');
        } else {
          setLoadedAttachment(att);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setOfficialLoadError('Unable to load the official routine right now. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoadingOfficial(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sectionTab, officialRoutine?.attachmentId, loadedAttachment?.id, onFetchAttachment]);

  // Clear stale attachment preview if official routine was deleted or replaced
  useEffect(() => {
    if (!officialRoutine) {
      setLoadedAttachment(null);
      setOfficialLoadError('');
    }
  }, [officialRoutine]);

  // Manage Blob URL safely for inline image/PDF preview and download
  useEffect(() => {
    if (!loadedAttachment) {
      setPreviewBlobUrl('');
      return;
    }
    const url = dataUrlToBlobUrl(loadedAttachment.dataUrl, loadedAttachment.mimeType);
    setPreviewBlobUrl(url);
    return () => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    };
  }, [loadedAttachment]);

  function flash(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }

  function startEditingSlot(slot: RoutineSlot) {
    setEditingSlotId(slot.id);
    setEditingRoom(slot.room || 'NSC');
    setCode(slot.code);
    setTitle(slot.title);
    setInstructor(slot.instructor);
    setDayOfWeek(slot.dayOfWeek);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setFormError('');
    setShowSlotForm(true);
    setSectionTab('class');
  }

  function resetSlotForm() {
    setEditingSlotId(null);
    setEditingRoom('');
    setCode('');
    setTitle('');
    setInstructor('');
    setDayOfWeek('Sun');
    setStartTime('10:00');
    setEndTime('11:00');
    setFormError('');
    setShowSlotForm(false);
  }

  async function handleSubmitSlot(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (code.trim().length < 2 || title.trim().length < 2 || instructor.trim().length < 2) {
      setFormError('Please fill in code, subject, and teacher.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase().slice(0, 20),
      title: title.trim().slice(0, 120),
      instructor: instructor.trim().slice(0, 80),
      room: (editingRoom.trim() || 'NSC').slice(0, 40),
      dayOfWeek,
      startTime,
      endTime,
    };

    setSubmitting(true);
    try {
      if (editingSlotId) {
        await onUpdateSlot(editingSlotId, payload);
        flash('Routine entry updated in Firebase.');
      } else {
        await onAddSlot(payload);
        flash('Routine entry added to Firebase.');
      }
      resetSlotForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save routine entry.');
    } finally {
      setSubmitting(false);
    }
  }

  function openUploadPanel() {
    setOfficialTitle(officialRoutine?.title || 'Official Class Routine');
    setDraftFile(null);
    setUploadError('');
    setShowUploadForm(true);
  }

  async function handleSubmitOfficialRoutine(e: FormEvent) {
    e.preventDefault();
    if (!onSaveOfficialRoutine) return;
    setUploadError('');

    if (!draftFile) {
      setUploadError('Please select a JPG, PNG, or PDF routine file to upload.');
      return;
    }

    const cleanTitle = (officialTitle.trim() || 'Official Class Routine').slice(0, 140);
    if (cleanTitle.length < 3) {
      setUploadError('Please enter a short title (at least 3 characters).');
      return;
    }

    setUploading(true);
    try {
      await onSaveOfficialRoutine(cleanTitle, draftFile);
      setLoadedAttachment(null);
      setShowUploadForm(false);
      setDraftFile(null);
      flash(
        officialRoutine
          ? 'Official routine file replaced in Firebase.'
          : 'Official routine file uploaded to Firebase.',
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload official routine.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Class Routine
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View the weekly class routine table or the official college routine document.
          </p>
        </div>

        {/* Simple Two-Option Switch for Students */}
        <div
          role="tablist"
          aria-label="Routine view options"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'class'}
            onClick={() => setSectionTab('class')}
            className={`flex-1 sm:flex-none px-4 py-2 min-h-[40px] sm:min-h-0 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              sectionTab === 'class'
                ? 'bg-[#0f1e36] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Class Routine
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'official'}
            onClick={() => setSectionTab('official')}
            className={`flex-1 sm:flex-none px-4 py-2 min-h-[40px] sm:min-h-0 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              sectionTab === 'official'
                ? 'bg-[#0f1e36] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Official Routine
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-medium rounded-lg px-4 py-2.5">
          {feedback}
        </div>
      )}

      {/* TAB 1: CLASS ROUTINE (5-column table: Day | Time | Code | Subject | Teacher) */}
      {sectionTab === 'class' && (
        <div className="space-y-4">
          {/* Day Filter + Admin Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDay('All')}
                className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedDay === 'All'
                    ? 'bg-white text-[#0f1e36] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Days
              </button>
              {COLLEGE_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedDay === day
                      ? 'bg-white text-[#0f1e36] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {day}
                  {day === activeDay ? ' •' : ''}
                </button>
              ))}
            </div>

            {isAdmin && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!hasLiveRoutine && (
                  <button
                    type="button"
                    onClick={() => void onImportStarter()}
                    disabled={importingStarter}
                    className="flex-1 sm:flex-none px-3.5 py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-[#0f1e36] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {importingStarter ? 'Saving...' : 'Load Sample to Firebase'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (showSlotForm) {
                      resetSlotForm();
                    } else {
                      setEditingSlotId(null);
                      setEditingRoom('NSC');
                      setShowSlotForm(true);
                    }
                  }}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] sm:min-h-0 text-xs sm:text-sm font-medium text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                >
                  {showSlotForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showSlotForm ? 'Close Form' : 'Add Routine'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Admin Add / Edit Form */}
          {showSlotForm && isAdmin && (
            <form
              onSubmit={handleSubmitSlot}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {editingSlotId ? 'Edit Routine Entry' : 'Add Routine Entry'}
              </h2>
              {formError && (
                <p className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Day</label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  >
                    {COLLEGE_DAYS.map((d) => (
                      <option key={d} value={d}>
                        {DAY_FULL_NAMES[d]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={20}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="PHY-101"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Teacher</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={instructor}
                    onChange={(e) => setInstructor(e.target.value)}
                    placeholder="Mr. Rahman"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Physics"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetSlotForm}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-sm font-medium text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
                >
                  {submitting
                    ? 'Saving...'
                    : editingSlotId
                      ? 'Save Changes'
                      : 'Save Routine Entry'}
                </button>
              </div>
            </form>
          )}

          {/* Main Routine Table — STRICTLY 5 Columns: Day | Time | Code | Subject | Teacher */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="bg-[#0f1e36] text-white text-xs font-semibold">
                    <th className="py-3 px-4 whitespace-nowrap">Day</th>
                    <th className="py-3 px-4 whitespace-nowrap">Time</th>
                    <th className="py-3 px-4 whitespace-nowrap">Code</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Teacher</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {visibleTableSlots.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 px-4 text-center text-sm text-slate-500">
                        {routine.length === 0
                          ? isAdmin
                            ? 'No routine entries yet. Click “Add Routine” to create the first entry.'
                            : 'Official class routine has not been published yet.'
                          : 'No classes scheduled for this day.'}
                      </td>
                    </tr>
                  ) : (
                    visibleTableSlots.map((slot) => (
                      <tr key={slot.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-900">
                          {DAY_FULL_NAMES[slot.dayOfWeek]}
                          {slot.dayOfWeek === activeDay && (
                            <span className="ml-1.5 text-[11px] font-semibold text-[#1d4ed8]">
                              Today
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          {slot.startTime}–{slot.endTime}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0f1e36] whitespace-nowrap">
                          {slot.code}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 min-w-[140px]">
                          {slot.title}
                        </td>
                        <td className="py-3 px-4 text-slate-600 min-w-[130px]">
                          {slot.instructor}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="sm:hidden px-4 py-2 text-[11px] text-slate-500 border-t border-slate-100 bg-slate-50/60">
              Swipe horizontally to view all 5 columns.
            </p>
          </div>

          {/* Admin-only Edit / Delete Controls (kept separate so the main table stays strictly 5 columns) */}
          {isAdmin && (
            <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Manage Routine Entries
                  </h2>
                  <p className="text-xs text-slate-500">
                    {hasLiveRoutine
                      ? 'Edit or delete Firebase routine entries below.'
                      : 'Showing sample routine preview. Click “Load Sample to Firebase” above to edit or delete them.'}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {liveSlots.length} saved
                </span>
              </div>

              {liveSlots.length > 0 && (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {[...liveSlots]
                    .filter((r) => selectedDay === 'All' || r.dayOfWeek === selectedDay)
                    .sort((a, b) => {
                      const dayDiff =
                        COLLEGE_DAYS.indexOf(a.dayOfWeek) - COLLEGE_DAYS.indexOf(b.dayOfWeek);
                      if (dayDiff !== 0) return dayDiff;
                      return a.startTime.localeCompare(b.startTime);
                    })
                    .map((slot) => (
                      <div
                        key={slot.id}
                        className="p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 font-mono">
                            {DAY_FULL_NAMES[slot.dayOfWeek]} · {slot.startTime}–{slot.endTime} ·{' '}
                            {slot.code}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {slot.title}
                          </p>
                          <p className="text-xs text-slate-600 truncate">{slot.instructor}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingSlot(slot)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteSlot(slot)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: OFFICIAL ROUTINE (Direct Image / PDF Viewer & Admin Upload/Replace/Delete) */}
      {sectionTab === 'official' && (
        <div className="space-y-4">
          {/* Admin Toolbar */}
          {isAdmin && onSaveOfficialRoutine && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl p-4">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900">
                  Official Routine File
                </h2>
                <p className="text-xs text-slate-500">
                  Upload a JPG/JPEG, PNG, or PDF copy of the college’s complete official routine.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openUploadPanel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{officialRoutine ? 'Replace File' : 'Upload Image / PDF'}</span>
                </button>
                {officialRoutine && onDeleteOfficialRoutine && (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteOfficial(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete File</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Admin Upload / Replace Form */}
          {showUploadForm && isAdmin && onSaveOfficialRoutine && (
            <form
              onSubmit={handleSubmitOfficialRoutine}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {officialRoutine ? 'Replace Official Routine File' : 'Upload Official Routine'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Close
                </button>
              </div>

              {uploadError && (
                <p className="text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {uploadError}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={officialTitle}
                  onChange={(e) => setOfficialTitle(e.target.value)}
                  placeholder="Official Class Routine"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36] focus:bg-white"
                />
              </div>

              <AttachmentField
                value={draftFile}
                onChange={setDraftFile}
                label="Select Official Routine (JPG, PNG, or PDF)"
                helperText="PDF up to 680 KB, or any JPG/JPEG/PNG photo (auto-compressed for fast loading)."
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !draftFile}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
                >
                  {uploading
                    ? 'Uploading...'
                    : officialRoutine
                      ? 'Save Replacement'
                      : 'Publish Routine File'}
                </button>
              </div>
            </form>
          )}

          {/* Student Viewer Card */}
          {!officialRoutine ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-[#0f1e36] flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                No official routine uploaded yet
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {isAdmin
                  ? 'Upload the college’s complete official routine as a JPG, PNG, or PDF file using the button above.'
                  : 'The college admin will upload the official routine image or PDF here when available.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
                    {officialRoutine.title}
                  </h2>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                    {officialRoutine.attachmentKind === 'pdf' ? (
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate max-w-[200px] sm:max-w-xs">
                      {officialRoutine.attachmentName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{officialRoutine.attachmentKind === 'pdf' ? 'PDF' : 'Image'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(officialRoutine.sizeBytes)}</span>
                    {officialRoutine.updatedAtLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Updated {officialRoutine.updatedAtLabel}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenAttachment && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAttachment(officialRoutine.attachmentId, officialRoutine.title)
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>
                        {officialRoutine.attachmentKind === 'pdf' ? 'Open PDF' : 'View Fullscreen'}
                      </span>
                    </button>
                  )}
                  {previewBlobUrl && (
                    <a
                      href={previewBlobUrl}
                      download={officialRoutine.attachmentName}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {officialRoutine.attachmentKind === 'pdf' ? 'Download PDF' : 'Download'}
                      </span>
                    </a>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 p-3 sm:p-5 flex items-center justify-center min-h-[280px]">
                {loadingOfficial ? (
                  <p className="text-sm text-slate-600">Loading official routine...</p>
                ) : officialLoadError ? (
                  <p className="text-sm text-red-700 text-center max-w-sm">{officialLoadError}</p>
                ) : !previewBlobUrl ? (
                  <p className="text-sm text-slate-500">Preview not available.</p>
                ) : officialRoutine.attachmentKind === 'image' ? (
                  <img
                    src={previewBlobUrl}
                    alt={officialRoutine.title}
                    className="w-full max-w-4xl max-h-[75vh] object-contain rounded-lg border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="w-full space-y-3">
                    <iframe
                      src={previewBlobUrl}
                      title={officialRoutine.title}
                      className="w-full h-[65vh] min-h-[420px] rounded-lg border border-slate-200 bg-white"
                    />
                    <p className="text-xs text-slate-500 text-center">
                      If the PDF preview appears blank on your phone, tap{' '}
                      <strong>Download PDF</strong> or <strong>Open PDF</strong> above.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {pendingDeleteSlot && (
        <ConfirmDeleteModal
          itemType="Routine Entry"
          itemName={`${DAY_FULL_NAMES[pendingDeleteSlot.dayOfWeek]} ${pendingDeleteSlot.startTime}–${pendingDeleteSlot.endTime} · ${pendingDeleteSlot.code} (${pendingDeleteSlot.title})`}
          onConfirm={async () => {
            await onDeleteSlot(pendingDeleteSlot.id);
            if (editingSlotId === pendingDeleteSlot.id) resetSlotForm();
            flash('Routine entry deleted from Firebase.');
          }}
          onCancel={() => setPendingDeleteSlot(null)}
        />
      )}

      {pendingDeleteOfficial && officialRoutine && onDeleteOfficialRoutine && (
        <ConfirmDeleteModal
          itemType="Official Routine File"
          itemName={`${officialRoutine.title} (${officialRoutine.attachmentName})`}
          onConfirm={async () => {
            await onDeleteOfficialRoutine();
            setLoadedAttachment(null);
            setShowUploadForm(false);
            flash('Official routine file deleted from Firebase.');
          }}
          onCancel={() => setPendingDeleteOfficial(false)}
        />
      )}
    </div>
  );
}
